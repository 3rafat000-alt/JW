"use client";

/** تخزين قرار الموافقة فقط (بلا استيرادات، لتفادي الاعتماد الدائري مع tracking). */
export type ConsentState = "granted" | "denied";

const KEY = "jw_consent";

export function getConsent(): ConsentState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v = (JSON.parse(raw) as { v?: string }).v;
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

/** يحفظ القرار مع وقته (سجل الموافقة الأول في المتصفح؛ والخادم يسجّل الحدث أيضاً). */
export function writeConsent(v: ConsentState) {
  try { localStorage.setItem(KEY, JSON.stringify({ v, at: new Date().toISOString() })); } catch { /* ignore */ }
}
