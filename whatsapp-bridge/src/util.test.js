import test from 'node:test';
import assert from 'node:assert/strict';
import { digits, toJid, safeEqual, extractText, typingDelay } from './util.js';

test('digits/jid', () => { assert.equal(digits('+965 1234-5678'), '96512345678'); assert.equal(toJid('+96512345678'), '96512345678@s.whatsapp.net'); });
test('safeEqual', () => { assert.ok(safeEqual('a', 'a')); assert.ok(!safeEqual('a', 'b')); assert.ok(!safeEqual('a', undefined)); });
test('extractText', () => { assert.equal(extractText({ conversation: ' hi ' }), 'hi'); assert.equal(extractText({ imageMessage: { caption: 'c' } }), 'c'); assert.equal(extractText(null), ''); });
test('typingDelay bounds', () => { assert.equal(typingDelay('x'), 1200); assert.equal(typingDelay('x'.repeat(1000)), 6000); });

import { groupHistory, chunkHistory, pnUser } from './util.js';

test('groupHistory: 1:1 chats only, text only, sorted, names from the customer', () => {
  const m = (jid, id, text, fromMe, ts, pushName) => ({ key: { remoteJid: jid, id, fromMe }, message: { conversation: text }, messageTimestamp: ts, pushName });
  const chats = groupHistory([
    m('96650@s.whatsapp.net', 'b', 'رد', true, 20),
    m('96650@s.whatsapp.net', 'a', 'مرحبا', false, 10, 'منى'),
    m('1203@g.us', 'g', 'مجموعة', false, 5),
    m('status@broadcast', 's', 'حالة', false, 5),
    { key: { remoteJid: '96650@s.whatsapp.net', id: 'x', fromMe: false }, message: { stickerMessage: {} }, messageTimestamp: 30 },
  ]);
  assert.equal(chats.length, 1);
  assert.equal(chats[0].phone, '96650');
  assert.equal(chats[0].name, 'منى');
  assert.deepEqual(chats[0].messages.map((x) => x.id), ['a', 'b']);
});

test('chunkHistory splits big chats and respects the message cap', () => {
  const big = { phone: '1', name: null, messages: Array.from({ length: 1300 }, (_, i) => ({ id: String(i), text: 't', from_me: false, ts: i })) };
  const parts = chunkHistory([big, { phone: '2', name: null, messages: [{ id: 'z', text: 't', from_me: true, ts: 1 }] }], 600);
  assert.ok(parts.every((p) => p.reduce((s, c) => s + c.messages.length, 0) <= 600));
  assert.equal(parts.flat().reduce((s, c) => s + c.messages.length, 0), 1301);
});

test('pnUser drops device suffix and domain', () => { assert.equal(pnUser('963982183110:12@s.whatsapp.net'), '963982183110'); });

test('groupHistory resolves LID chats to real phones and flags unresolved ones', () => {
  const m = (jid, id, extra = {}) => ({ key: { remoteJid: jid, id, fromMe: false, ...extra }, message: { conversation: 'hi' }, messageTimestamp: 1 });
  const chats = groupHistory([
    m('111@lid', 'a'), m('222@lid', 'b'), m('333@lid', 'c', { remoteJidAlt: '96650@s.whatsapp.net' }),
  ], { '111@lid': '96599' });
  const by = Object.fromEntries(chats.map((c) => [c.phone, c.lid]));
  assert.deepEqual(by, { '96599': false, '222': true, '96650': false });
});
