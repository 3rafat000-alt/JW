import { timingSafeEqual } from 'node:crypto';

export const digits = (s) => String(s || '').replace(/\D+/g, '');
export const toJid = (n) => `${digits(n)}@s.whatsapp.net`;
/** رقم المستخدم من JID (يُسقط لاحقة الجهاز :N والنطاق). */
export const pnUser = (jid) => digits(String(jid || '').split('@')[0].split(':')[0]);

export function safeEqual(a, b) {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  return x.length === y.length && timingSafeEqual(x, y);
}

/** يستخرج النص من أنواع رسائل واتساب الشائعة. */
export function extractText(message) {
  if (!message) return '';
  return (
    message.conversation ||
    message.extendedTextMessage?.text ||
    message.imageMessage?.caption ||
    message.videoMessage?.caption ||
    ''
  ).trim();
}

/** تأخير بشري: يتناسب مع طول الرد (حدّ أدنى وأقصى). */
export function typingDelay(text) {
  return Math.min(6000, Math.max(1200, text.length * 35));
}

/**
 * يجمّع رسائل تاريخ واتساب (messaging-history.set) في محادثات فردية: لا مجموعات ولا حالات ولا رسائل بلا نص.
 * يعيد [{ phone, name, messages: [{ id, text, from_me, ts }] }] مرتّبة زمنياً.
 */
export function groupHistory(messages, lidToPhone = {}) {
  const byPhone = new Map();
  for (const m of messages || []) {
    const jid = m?.key?.remoteJid || '';
    if (!jid.endsWith('@s.whatsapp.net') && !jid.endsWith('@lid')) continue;
    const text = extractText(m.message);
    if (!text) continue;
    // واتساب يخفي رقم من لا تحفظينه خلف معرّف LID: نستبدله بالرقم الحقيقي متى عُرف، وإلا نعلّمه lid.
    const alt = m.key.remoteJidAlt && m.key.remoteJidAlt.endsWith('@s.whatsapp.net') ? m.key.remoteJidAlt : null;
    const real = alt ? pnUser(alt) : jid.endsWith('@lid') ? (lidToPhone[jid] || null) : pnUser(jid);
    const phone = real || digits(jid.split('@')[0]);
    if (!phone) continue;
    const lid = !real;
    const chat = byPhone.get(phone) || { phone, lid, name: null, messages: [] };
    if (!m.key.fromMe && m.pushName) chat.name = m.pushName;
    chat.messages.push({ id: m.key.id || null, text, from_me: !!m.key.fromMe, ts: Number(m.messageTimestamp) || null });
    byPhone.set(phone, chat);
  }
  const chats = [...byPhone.values()];
  for (const c of chats) c.messages.sort((a, b) => (a.ts || 0) - (b.ts || 0));
  return chats;
}

/** يقسّم المحادثات إلى طلبات لا يتجاوز عدد رسائل كلٍّ منها الحدّ (تقسيم المحادثة الطويلة نفسها عند الحاجة). */
export function chunkHistory(chats, maxMessages = 600) {
  const out = [];
  let cur = [];
  let n = 0;
  const flush = () => { if (cur.length) out.push(cur); cur = []; n = 0; };
  for (const c of chats) {
    for (let i = 0; i < c.messages.length; i += maxMessages) {
      const part = c.messages.slice(i, i + maxMessages);
      if (n + part.length > maxMessages || cur.length >= 50) flush();
      cur.push({ phone: c.phone, lid: !!c.lid, name: c.name, messages: part });
      n += part.length;
    }
  }
  flush();
  return out;
}
