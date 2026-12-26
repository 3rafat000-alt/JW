import test from 'node:test';
import assert from 'node:assert/strict';
import { CLOSE_CODES, decideReconnect } from './reconnect.js';

const base = { loginWithLid: false, hasLid: true, postPairing: false, postPairingRetryUsed: false, attempts: 0 };

test('515 restarts quickly with saved credentials', () => {
  assert.deepEqual(decideReconnect({ ...base, code: CLOSE_CODES.restartRequired }), { action: 'restart', delay: 1000 });
});

test('440 replaced keeps credentials and retries slowly', () => {
  assert.deepEqual(decideReconnect({ ...base, code: CLOSE_CODES.connectionReplaced }), { action: 'replaced', delay: 20000 });
});

test('401 after pairing with phone login switches to LID once', () => {
  assert.deepEqual(
    decideReconnect({ ...base, code: CLOSE_CODES.loggedOut, postPairing: true }),
    { action: 'switch-to-lid', delay: 5000 },
  );
  assert.equal(
    decideReconnect({ ...base, code: CLOSE_CODES.loggedOut, postPairing: true, loginWithLid: true }).action,
    'post-pairing-retry',
  );
});

test('401 after pairing without LID retries once then clears', () => {
  assert.equal(
    decideReconnect({ ...base, code: CLOSE_CODES.loggedOut, postPairing: true, hasLid: false }).action,
    'post-pairing-retry',
  );
  assert.equal(
    decideReconnect({ ...base, code: CLOSE_CODES.loggedOut, postPairing: true, hasLid: false, postPairingRetryUsed: true }).action,
    'clear-auth',
  );
});

test('401 outside the post-pairing window clears auth', () => {
  assert.deepEqual(
    decideReconnect({ ...base, code: CLOSE_CODES.loggedOut }),
    { action: 'clear-auth', delay: 1500 },
  );
});

test('other disconnects back off exponentially up to 60s', () => {
  assert.deepEqual(decideReconnect({ ...base, code: 428, attempts: 0 }), { action: 'backoff', delay: 3000 });
  assert.deepEqual(decideReconnect({ ...base, code: 428, attempts: 3 }), { action: 'backoff', delay: 24000 });
  assert.deepEqual(decideReconnect({ ...base, code: 428, attempts: 9 }), { action: 'backoff', delay: 60000 });
});
