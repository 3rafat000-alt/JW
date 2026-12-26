import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { authHasCreds, backupAuth, restoreAuthIfMissing, quarantineAuth } from './auth-store.js';

function tmp() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'jw-auth-'));
  return { root, auth: path.join(root, 'auth'), backup: path.join(root, 'auth-backup') };
}
function makeAuth(dir, extra = {}) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'creds.json'), JSON.stringify({ me: { id: '1@s.whatsapp.net' }, ...extra }));
  fs.writeFileSync(path.join(dir, 'app-state-sync-key-1.json'), '{"k":1}');
}

test('backup copies a valid session atomically', () => {
  const { auth, backup } = tmp();
  makeAuth(auth);
  assert.equal(backupAuth(auth, backup), true);
  assert.equal(authHasCreds(backup), true);
  assert.equal(fs.existsSync(path.join(backup, 'app-state-sync-key-1.json')), true);
});

test('backup does nothing when there is no creds.json', () => {
  const { auth, backup } = tmp();
  fs.mkdirSync(auth, { recursive: true });
  assert.equal(backupAuth(auth, backup), false);
  assert.equal(fs.existsSync(backup), false);
});

test('restore brings the session back only when the active dir lost creds.json', () => {
  const { auth, backup } = tmp();
  makeAuth(auth);
  backupAuth(auth, backup);
  fs.rmSync(auth, { recursive: true, force: true });
  fs.mkdirSync(auth, { recursive: true });
  assert.equal(restoreAuthIfMissing(auth, backup), true);
  assert.equal(authHasCreds(auth), true);
  // لا استرجاع ثانٍ إن كانت الجلسة النشطة سليمة
  assert.equal(restoreAuthIfMissing(auth, backup), false);
});

test('restore is a no-op when no backup exists', () => {
  const { auth, backup } = tmp();
  assert.equal(restoreAuthIfMissing(auth, backup), false);
});

test('quarantine moves the dead session, removes the backup and recreates an empty auth dir', () => {
  const { auth, backup, root } = tmp();
  makeAuth(auth);
  backupAuth(auth, backup);
  const moved = quarantineAuth(auth, backup, Date.parse('2026-12-26T14:00:00Z'));
  assert.ok(moved && moved.includes('auth-lost-2026-12-26T14-00-00-000Z'));
  assert.equal(fs.existsSync(path.join(moved, 'creds.json')), true);
  assert.equal(fs.existsSync(backup), false);
  assert.equal(fs.existsSync(auth), true);
  assert.equal(authHasCreds(auth), false);
  assert.equal(fs.readdirSync(root).filter((n) => n.startsWith('auth-lost-')).length, 1);
});

test('quarantine keeps only the last 3 lost sessions', () => {
  const { auth, backup, root } = tmp();
  for (let i = 0; i < 5; i++) {
    makeAuth(auth);
    quarantineAuth(auth, backup, Date.parse('2026-12-26T14:00:00Z') + i * 1000);
  }
  const lost = fs.readdirSync(root).filter((n) => n.startsWith('auth-lost-')).sort();
  assert.equal(lost.length, 3);
  assert.ok(lost[2].includes('14-00-04-000Z'));
});
