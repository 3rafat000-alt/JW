// حماية جلسة واتساب: نسخة احتياطية من مجلد المصادقة، استرجاع عند الفقدان،
// وعزل (بدل الحذف) عند خروج نهائي. كل الدوال متزامنة وقابلة للاختبار بمجلدات مؤقتة.
import fs from 'node:fs';
import path from 'node:path';

const CREDS = 'creds.json';

export function authHasCreds(dir) {
  try {
    return fs.existsSync(path.join(dir, CREDS));
  } catch {
    return false;
  }
}

function copyDir(src, dest) {
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(src, dest, { recursive: true, force: true });
}

/** نسخة ذرّية من الجلسة الصالحة إلى backupDir. تعيد true إذا نُسخت. */
export function backupAuth(authDir, backupDir) {
  if (!authHasCreds(authDir)) return false;
  const tmp = `${backupDir}.tmp-${process.pid}`;
  try {
    copyDir(authDir, tmp);
    fs.rmSync(backupDir, { recursive: true, force: true });
    fs.renameSync(tmp, backupDir);
    return true;
  } catch {
    fs.rmSync(tmp, { recursive: true, force: true });
    return false;
  }
}

/** إذا فُقدت الجلسة النشطة (مجلد فارغ/تالف) وكانت هناك نسخة احتياطية صالحة نُستعادت. */
export function restoreAuthIfMissing(authDir, backupDir) {
  if (authHasCreds(authDir) || !authHasCreds(backupDir)) return false;
  try {
    copyDir(backupDir, authDir);
    return true;
  } catch {
    return false;
  }
}

function stamp(now) {
  return new Date(now).toISOString().replace(/[:.]/g, '-');
}

/**
 * جلسة انتهت نهائياً (فُصل الجهاز من الهاتف): لا نحذفها، نعزلها في مجلد مؤرَّخ للتشخيص
 * ونحتفظ بآخر keep نسخ فقط. تُعاد إنشاء authDir فارغًا لاستقبال QR جديد.
 */
export function quarantineAuth(authDir, backupDir, now = Date.now(), keep = 3) {
  let quarantined = null;
  if (fs.existsSync(authDir)) {
    const target = `${authDir}-lost-${stamp(now)}`;
    try {
      fs.renameSync(authDir, target);
      quarantined = target;
    } catch {
      try {
        copyDir(authDir, target);
        fs.rmSync(authDir, { recursive: true, force: true });
        quarantined = target;
      } catch {
        /* ignore */
      }
    }
  }
  // النسخة الاحتياطية تنتمي للجلسة المنتهية، فلا تُسترجَع لاحقاً.
  try {
    fs.rmSync(backupDir, { recursive: true, force: true });
  } catch {
    /* ignore */
  }
  fs.mkdirSync(authDir, { recursive: true });
  pruneQuarantines(authDir, keep);
  return quarantined;
}

export function pruneQuarantines(authDir, keep = 3) {
  const parent = path.dirname(authDir);
  const prefix = `${path.basename(authDir)}-lost-`;
  let dirs = [];
  try {
    dirs = fs.readdirSync(parent).filter((n) => n.startsWith(prefix)).sort();
  } catch {
    return;
  }
  for (const old of dirs.slice(0, Math.max(0, dirs.length - keep))) {
    try {
      fs.rmSync(path.join(parent, old), { recursive: true, force: true });
    } catch {
      /* ignore */
    }
  }
}
