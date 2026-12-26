import http from 'node:http';
import fs from 'node:fs';
import pino from 'pino';
import makeWASocket, { useMultiFileAuthState, fetchLatestBaileysVersion, Browsers } from '@whiskeysockets/baileys';
import { config } from './config.js';
import { decideReconnect } from './reconnect.js';
import { authHasCreds, backupAuth, restoreAuthIfMissing, quarantineAuth } from './auth-store.js';
import { digits, toJid, safeEqual, extractText, typingDelay, groupHistory, chunkHistory, pnUser } from './util.js';

const log = pino({ level: process.env.LOG_LEVEL || 'info' });
const BACKUP_DIR = `${config.authDir}-backup`;
const state = {
  state: 'disconnected', qr: null, phone: null,
  paired: false, login: 'phone', connected_since: null,
  last_disconnect: null, auth_backup_at: null, auth_backups: 0,
};
let sock = null;
let stopping = false;
let attempts = 0; // محاولات إعادة الاتصال المتتالية (تأخير تدريجي حتى لا نُغرق واتساب)
const sentIds = new Set(); // رسائل أرسلها الجسر نفسه، كي لا تُحسب كرسائل الشيخة
let scheduled = null; // مؤقّت إعادة الاتصال الوحيد (يمنع فتح جلسات متوازية)
let last515At = 0; // وقت آخر «إعادة التشغيل مطلوبة» — يحدث مباشرة بعد نجاح المسح
let postPairingRetryUsed = false;
let waVersion = null; // نُثبّت إصدار واتساب طوال عمر العملية (تغييره بين إعادة الاتصال يسبب 428 ثم 401)
let backupTimer = null;
let connectingSince = 0;

const lidFlagPath = () => `${config.authDir}/.login-with-lid`;
const usingLid = () => fs.existsSync(lidFlagPath());
const maskPhone = (p) => (p ? `…${String(p).slice(-4)}` : null);

function scheduleConnect(delay) {
  if (stopping) return;
  if (scheduled) clearTimeout(scheduled);
  scheduled = setTimeout(() => { scheduled = null; connect().catch((e) => log.error(e)); }, delay);
}

/** نسخة احتياطية مؤجّلة (ثانية واحدة) بعد أي تحديث للجلسة — تحافظ على آخر creds صالحة. */
function scheduleBackup() {
  if (backupTimer) clearTimeout(backupTimer);
  backupTimer = setTimeout(() => {
    backupTimer = null;
    if (backupAuth(config.authDir, BACKUP_DIR)) {
      state.auth_backup_at = new Date().toISOString();
      state.auth_backups = (state.auth_backups || 0) + 1;
    }
  }, 1000);
}

async function resolveVersion() {
  if (waVersion) return waVersion;
  try {
    const { version } = await fetchLatestBaileysVersion();
    waVersion = version;
  } catch (e) {
    log.warn({ err: e.message }, 'could not fetch WhatsApp version; using library default');
  }
  return waVersion;
}

async function notifyLaravel(payload) {
  try {
    const r = await fetch(`${config.laravelUrl}/api/whatsapp/incoming`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Bridge-Secret': config.secret },
      body: JSON.stringify(payload),
    });
    if (!r.ok) log.warn({ status: r.status }, 'laravel rejected message');
  } catch (e) {
    log.error({ err: e.message }, 'laravel unreachable');
  }
}

/** يحوّل معرّفات LID إلى أرقام هواتف حقيقية من خريطة واتساب المحفوظة ({ 'xxx@lid': 'رقم' }). */
async function lidToPhone(lidJids) {
  const out = {};
  const list = [...new Set(lidJids)];
  if (!list.length || !sock?.signalRepository?.lidMapping) return out;
  try {
    const r = await sock.signalRepository.lidMapping.getPNsForLIDs(list);
    for (const x of r || []) if (x?.pn) out[x.lid] = pnUser(x.pn);
  } catch (e) {
    log.warn({ err: e.message }, 'lid lookup failed');
  }
  return out;
}

/** يرسل تاريخ المحادثات القديمة إلى Laravel دفعات صغيرة ليستفيد منها التدريب العميق. */
async function importHistory(messages) {
  const lids = (messages || []).filter((m) => m?.key?.remoteJid?.endsWith('@lid') && !m.key.remoteJidAlt).map((m) => m.key.remoteJid);
  const parts = chunkHistory(groupHistory(messages, await lidToPhone(lids)));
  let chats = 0;
  for (const part of parts) {
    try {
      const r = await fetch(`${config.laravelUrl}/api/whatsapp/history`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Bridge-Secret': config.secret },
        body: JSON.stringify({ chats: part }),
      });
      if (!r.ok) log.warn({ status: r.status }, 'laravel rejected history');
      else chats += part.length;
    } catch (e) {
      log.error({ err: e.message }, 'history upload failed');
    }
  }
  if (parts.length) log.info({ requests: parts.length, chats }, 'history imported');
}

async function connect() {
  // إذا فُقد مجلد الجلسة النشط لأي سبب بينما النسخة الاحتياطية سليمة، نستعيدها قبل الاتصال.
  if (!authHasCreds(config.authDir) && restoreAuthIfMissing(config.authDir, BACKUP_DIR)) {
    log.warn('active session missing; restored from backup');
  }
  const { state: auth, saveCreds } = await useMultiFileAuthState(config.authDir);
  const version = await resolveVersion();
  // تاريخ المحادثات يصل مرة واحدة عند «ربط جديد» فقط: نطلبه كاملاً بهوية سطح مكتب ونستورده دون أي ردّ آلي.
  // الجلسة المسجّلة سابقاً تُترك بهويتها الأصلية (تغيير هويتها يجعل واتساب يغلق الاتصال بـ428).
  // مطفأة افتراضياً (WA_FULL_HISTORY=1 لتفعيلها): هوية سطح المكتب قد ترفضها واتساب (428) فتعطّل الاتصال كله.
  const fresh = !auth.creds?.registered && process.env.WA_FULL_HISTORY === '1';
  const loginWithLid = usingLid() && !!auth.creds?.me?.lid;
  state.paired = !!auth.creds?.registered;
  state.login = loginWithLid ? 'lid' : 'phone';
  const socket = makeWASocket({
    version, auth, logger: pino({ level: 'silent' }), markOnlineOnConnect: false,
    syncFullHistory: fresh, loginWithLid,
    keepAliveIntervalMs: 30000, connectTimeoutMs: 60000, defaultQueryTimeoutMs: 60000, retryRequestDelayMs: 500,
    ...(fresh ? { browser: Browsers.macOS('Desktop') } : {}),
  });
  sock = socket;
  sock.ev.on('creds.update', async () => {
    await saveCreds();
    scheduleBackup();
  });

  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (sock !== socket) return; // event from an old, superseded socket
    if (qr) { state.state = 'qr'; state.qr = qr; state.paired = false; connectingSince = 0; }
    if (connection === 'connecting' && !qr) { state.state = 'connecting'; connectingSince ||= Date.now(); }
    if (connection === 'open') {
      attempts = 0; last515At = 0; postPairingRetryUsed = false; connectingSince = 0;
      state.state = 'connected'; state.qr = null;
      state.phone = digits(socket.user?.id?.split(':')[0]);
      state.connected_since = new Date().toISOString();
      state.last_disconnect = null;
      state.paired = true;
      state.login = loginWithLid ? 'lid' : 'phone';
      log.info({ phone: maskPhone(state.phone), login: state.login }, 'whatsapp connected');
      scheduleBackup();
    }
    if (connection === 'close') {
      state.state = 'disconnected'; state.qr = null; state.connected_since = null; connectingSince = 0;
      const code = lastDisconnect?.error?.output?.statusCode;
      const reason = String(lastDisconnect?.error?.message || '');
      state.last_disconnect = { code: code ?? null, reason, at: new Date().toISOString() };
      log.warn({ code, reason }, 'connection closed');
      const postPairing = last515At > 0 && Date.now() - last515At < 180000;
      const decision = decideReconnect({
        code,
        loginWithLid,
        hasLid: !!auth.creds?.me?.lid,
        postPairing,
        postPairingRetryUsed,
        attempts,
      });
      if (decision.action === 'restart') {
        // 515: نجح المسح — نعيد الاتصال فوراً بالبيانات المحفوظة.
        last515At = Date.now(); postPairingRetryUsed = false;
        log.info('pairing completed (515); reconnecting with saved credentials');
      } else if (decision.action === 'replaced') {
        // 440: جهاز آخر أخذ الجلسة (ليس خروجاً).
        log.warn('session replaced by another client; retrying slowly');
      } else if (decision.action === 'switch-to-lid') {
        // 401 بعد المسح مع دخول برقم الهاتف: نجرب دخول LID (Baileys #2248).
        log.warn('post-pairing 401 with phone login; retrying with LID login');
        try { fs.writeFileSync(lidFlagPath(), new Date().toISOString()); } catch (e) { log.error({ err: e.message }, 'lid flag write failed'); }
      } else if (decision.action === 'post-pairing-retry') {
        // 401 مؤقّت بعد 515 (Evolution API #2498): محاولة واحدة قبل اعتبار الجلسة منتهية.
        postPairingRetryUsed = true;
        log.warn('post-pairing 401; retrying once before considering the session dead');
      } else if (decision.action === 'clear-auth') {
        // فُصل الرقم من الهاتف (خروج صريح): الجلسة ميتة. نعزلها مؤرَّخة للتشخيص ونستقبل QR جديداً.
        log.warn('logged out; quarantining auth dir and restarting pairing');
        try {
          const moved = quarantineAuth(config.authDir, BACKUP_DIR);
          state.paired = false;
          log.info({ quarantined: moved ? moved.split('/').pop() : null }, 'session quarantined');
        } catch (e) { log.error({ err: e.message }, 'auth cleanup failed'); }
      } else {
        attempts = Math.min(attempts + 1, 10);
      }
      scheduleConnect(decision.delay);
    }
  });

  sock.ev.on('messaging-history.set', ({ messages }) => { importHistory(messages).catch((e) => log.error({ err: e.message }, 'history import failed')); });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const m of messages) {
      const jid = m.key.remoteJid || '';
      if (!jid.endsWith('@s.whatsapp.net') && !jid.endsWith('@lid')) continue; // لا مجموعات ولا حالات
      if (m.key.fromMe && sentIds.has(m.key.id)) continue;
      const text = extractText(m.message);
      if (!text) continue;
      // مع LID نفضّل الرقم الحقيقي (من الحقل البديل أو من خريطة واتساب)؛ وإن لم يُعرف نرسل المعرّف مع lid=true.
      let real = m.key.remoteJidAlt && m.key.remoteJidAlt.endsWith('@s.whatsapp.net') ? pnUser(m.key.remoteJidAlt) : null;
      if (!real && jid.endsWith('@lid')) real = (await lidToPhone([jid]))[jid] || null;
      if (!real && jid.endsWith('@s.whatsapp.net')) real = pnUser(jid);
      await notifyLaravel({
        from: real || digits(jid.split('@')[0]),
        lid: !real,
        name: m.pushName || null,
        text,
        message_id: m.key.id,
        timestamp: Number(m.messageTimestamp) || null,
        from_me: !!m.key.fromMe,
      });
    }
  });
}

async function send(to, text, lid = false) {
  if (state.state !== 'connected' || !sock) throw new Error('not connected');
  const jid = lid ? `${digits(to)}@lid` : toJid(to);
  await sock.presenceSubscribe(jid);
  await sock.sendPresenceUpdate('composing', jid);
  await new Promise((r) => setTimeout(r, typingDelay(text)));
  await sock.sendPresenceUpdate('paused', jid);
  const res = await sock.sendMessage(jid, { text });
  if (res?.key?.id) { sentIds.add(res.key.id); if (sentIds.size > 500) sentIds.delete(sentIds.values().next().value); }
}

async function readBody(req) {
  let size = 0; const chunks = [];
  for await (const c of req) { size += c.length; if (size > 100_000) throw new Error('too large'); chunks.push(c); }
  return chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : {};
}

const server = http.createServer(async (req, res) => {
  const reply = (code, body) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
  if (!safeEqual(req.headers['x-bridge-secret'], config.secret)) return reply(403, { error: 'forbidden' });
  try {
    if (req.method === 'GET' && req.url === '/status') return reply(200, state);
    if (req.method === 'POST' && req.url === '/send') {
      const { to, text, lid } = await readBody(req);
      if (!digits(to) || !text) return reply(422, { error: 'to/text required' });
      await send(to, String(text), !!lid);
      return reply(200, { ok: true });
    }
    if (req.method === 'POST' && req.url === '/resolve') {
      if (state.state !== 'connected') return reply(503, { error: 'not connected' });
      const { lids } = await readBody(req);
      const jids = (Array.isArray(lids) ? lids : []).slice(0, 500).map((d) => `${digits(d)}@lid`);
      const found = await lidToPhone(jids);
      const map = {};
      for (const j of jids) map[j.split('@')[0]] = found[j] || null;
      return reply(200, { map });
    }
    if (req.method === 'POST' && req.url === '/restart') {
      // إعادة تشغيل حقيقية: نغلق المقبس الحالي ثم نفتح اتصالاً جديداً حتى لو كان مغلقاً أصلاً.
      const old = sock; sock = null;
      try { old?.end(undefined); } catch { /* already closed */ }
      scheduleConnect(500);
      return reply(200, { ok: true });
    }
    if (req.method === 'POST' && req.url === '/logout') {
      stopping = true;
      if (scheduled) { clearTimeout(scheduled); scheduled = null; }
      try { await sock?.logout(); } catch { /* ignore */ }
      state.state = 'disconnected'; state.qr = null; state.phone = null; state.connected_since = null; state.paired = false;
      stopping = false; scheduleConnect(1500);
      return reply(200, { ok: true });
    }
    return reply(404, { error: 'not found' });
  } catch (e) {
    log.error({ err: e.message }, 'request failed');
    return reply(e.message === 'not connected' ? 503 : 500, { error: e.message });
  }
});

/** حارس الاتصال: إذا علق المقبس في «جارٍ الاتصال» أكثر من 90 ثانية يُستبدل بجلسة جديدة. */
setInterval(() => {
  if (stopping || state.state !== 'connecting' || !connectingSince) return;
  if (Date.now() - connectingSince < 90000) return;
  log.warn({ stuckMs: Date.now() - connectingSince }, 'connection stuck; forcing reconnect');
  connectingSince = 0;
  const old = sock; sock = null;
  try { old?.end(new Error('watchdog timeout')); } catch { /* already closed */ }
  scheduleConnect(1000);
}, 15000).unref();

// نسخة احتياطية أخيرة عند إيقاف الحاوية بشكل طبيعي (docker stop/restart).
for (const sig of ['SIGTERM', 'SIGINT']) {
  process.on(sig, () => {
    if (backupAuth(config.authDir, BACKUP_DIR)) state.auth_backup_at = new Date().toISOString();
    process.exit(0);
  });
}

server.listen(config.port, config.host, () => log.info(`bridge on http://${config.host}:${config.port}`));
connect().catch((e) => log.error(e));
