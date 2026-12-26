// قواعد إعادة الاتصال بعد إغلاق مقبس واتساب (أكواد DisconnectReason في Baileys).
export const CLOSE_CODES = { restartRequired: 515, connectionReplaced: 440, loggedOut: 401 };

export function decideReconnect({ code, loginWithLid, hasLid, postPairing, postPairingRetryUsed, attempts = 0 }) {
  if (code === CLOSE_CODES.restartRequired) {
    return { action: 'restart', delay: 1000 };
  }
  if (code === CLOSE_CODES.connectionReplaced) {
    return { action: 'replaced', delay: 20000 };
  }
  if (code === CLOSE_CODES.loggedOut) {
    // أول دخول بعد المسح: واتساب قد يرفض رقم الهاتف ويطلب LID (Baileys #2248).
    if (postPairing && !loginWithLid && hasLid) {
      return { action: 'switch-to-lid', delay: 5000 };
    }
    // أو يكون 401 المؤقّت إغلاقاً لحجرة الجلسة القديمة بعد 515 (Evolution API #2498).
    if (postPairing && !postPairingRetryUsed) {
      return { action: 'post-pairing-retry', delay: 8000 };
    }
    return { action: 'clear-auth', delay: 1500 };
  }
  return { action: 'backoff', delay: Math.min(60000, 3000 * 2 ** Math.min(attempts, 5)) };
}
