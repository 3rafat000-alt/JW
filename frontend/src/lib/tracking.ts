"use client";

const ATTR_KEY = "jw_attr";
const SESSION_KEY = "jw_session";
const PENDING_KEY = "jw_click_pending";
const KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "wbraid", "gbraid"] as const;

export type Attribution = {
  utm: { source?: string; medium?: string; campaign?: string; term?: string; content?: string };
  gclid?: string;
  wbraid?: string;
  gbraid?: string;
  landing_url?: string;
  referrer?: string;
};

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

import { getConsent } from "./consent-store";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

function safeGet(k: string) {
  try { return localStorage.getItem(k); } catch { return null; }
}
function safeSet(k: string, v: string) {
  try { localStorage.setItem(k, v); } catch { /* ignore */ }
}

export function captureAttribution(): Attribution {
  if (typeof window === "undefined") return { utm: {} };
  const stored = safeGet(ATTR_KEY);
  const params = new URLSearchParams(window.location.search);
  const hasNew = KEYS.some((k) => params.get(k));
  if (stored && !hasNew) {
    try { return JSON.parse(stored) as Attribution; } catch { /* fallthrough */ }
  }
  const g = (k: string) => params.get(k) || undefined;
  const consented = getConsent() === "granted";
  const ids = { gclid: g("gclid"), wbraid: g("wbraid"), gbraid: g("gbraid") };
  // معرّفات نقر الإعلان لا تُخزَّن ولا تُرسَل إلا بعد موافقة الزائرة؛ قبلها تُحفظ مؤقتاً في الجلسة فقط.
  if (!consented && (ids.gclid || ids.wbraid || ids.gbraid)) {
    try { sessionStorage.setItem(PENDING_KEY, JSON.stringify(ids)); } catch { /* ignore */ }
  }
  const attr: Attribution = {
    utm: {
      source: g("utm_source"),
      medium: g("utm_medium"),
      campaign: g("utm_campaign"),
      term: g("utm_term"),
      content: g("utm_content"),
    },
    ...(consented ? ids : {}),
    landing_url: window.location.href,
    referrer: document.referrer || undefined,
  };
  safeSet(ATTR_KEY, JSON.stringify(attr));
  return attr;
}

/** بعد الموافقة: تُدمج معرّفات النقر المؤقتة في الإسناد المحفوظ لتصل إلى التحويلات. */
export function promoteClickIds() {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return;
    const ids = JSON.parse(raw) as Pick<Attribution, "gclid" | "wbraid" | "gbraid">;
    const stored = safeGet(ATTR_KEY);
    const attr = stored ? (JSON.parse(stored) as Attribution) : { utm: {} };
    safeSet(ATTR_KEY, JSON.stringify({ ...attr, ...ids }));
    sessionStorage.removeItem(PENDING_KEY);
  } catch { /* ignore */ }
}

export function getSessionToken() {
  return safeGet(SESSION_KEY);
}
export function setSessionToken(t: string) {
  safeSet(SESSION_KEY, t);
}

export type TrackName =
  | "page_view" | "cta_click" | "whatsapp_click" | "chat_open" | "chat_started" | "scroll_depth"
  | "booking_ready" | "generate_lead" | "consent_granted" | "consent_denied";

const GTM_NAME: Partial<Record<TrackName, string>> = { whatsapp_click: "send_whatsapp" };

const WA_KEY = "jw_wa_at";
const REF_KEY = "jw_last_ref";
const REPEAT_WINDOW_MS = 30 * 24 * 3600 * 1000;

/** هل تواصلت هذه الزائرة معنا عبر واتساب قبل (خلال 30 يوماً)؟ وما رقم استشارتها الأخير؟ */
export function returningContact(): { contacted: boolean; ref: string | null } {
  const at = Number(safeGet(WA_KEY) || 0);
  return { contacted: !!at && Date.now() - at < REPEAT_WINDOW_MS, ref: safeGet(REF_KEY) };
}

export function track(event: TrackName, params: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  const a = captureAttribution();
  const merged: Record<string, unknown> = {
    ...params,
    utm_source: a.utm.source,
    utm_medium: a.utm.medium,
    utm_campaign: a.utm.campaign,
    // الكلمة والمجموعة الإعلانية مع كل حدث (لا مع المحادثات فقط) لنعرف أي كلمة جلبت زواراً لم يتواصلوا.
    utm_term: a.utm.term,
    utm_content: a.utm.content,
    gclid: a.gclid,
  };
  // اسم الحدث لدى Google (مشغّل GTM) يختلف عن اسمه الداخلي: نقرة واتساب = send_whatsapp.
  // العميلة العائدة (تواصلت خلال 30 يوماً) لا تُحتسب تحويلاً جديداً: يُدفع لها اسم آخر لا يرتبط بوسم التحويل.
  let gtmName = GTM_NAME[event] ?? event;
  if (event === "whatsapp_click") {
    if (returningContact().contacted) { gtmName = "send_whatsapp_repeat"; merged.repeat = true; }
    else safeSet(WA_KEY, String(Date.now()));
  }
  if (typeof params.consultation_id === "string") safeSet(REF_KEY, params.consultation_id);
  (window.dataLayer = window.dataLayer || []).push({ event: gtmName, ...merged });
  try {
    const body = JSON.stringify({ event, session_token: getSessionToken() ?? undefined, params: merged });
    if (navigator.sendBeacon) {
      navigator.sendBeacon(`${API}/public/events`, new Blob([body], { type: "application/json" }));
    } else {
      void fetch(`${API}/public/events`, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
    }
  } catch { /* tracking must never break the page */ }
}

const VISITOR_KEY = "jw_visitor";

/** معرّف عشوائي لجلسة المتصفح الحالية (لا يرتبط بشخص ولا يُخزَّن بعد إغلاق التبويب). */
function visitorId(): string {
  try {
    let v = sessionStorage.getItem(VISITOR_KEY);
    if (!v) { v = crypto.randomUUID(); sessionStorage.setItem(VISITOR_KEY, v); }
    return v;
  } catch {
    return crypto.randomUUID();
  }
}

/**
 * نبض الحضور: يخبر اللوحة أن زائراً على الموقع الآن (يُرسل كل 25 ثانية والصفحة ظاهرة).
 * الخادم يسجّل بلد الزيارة فقط من ترويسة Cloudflare، ولا يخزّن عنوان IP.
 */
export function startPresence(): () => void {
  if (typeof window === "undefined") return () => {};
  const beat = () => {
    if (document.visibilityState !== "visible") return;
    const q = new URLSearchParams(window.location.search);
    const body = JSON.stringify({
      visitor_id: visitorId(), path: window.location.pathname,
      source: q.get("utm_source") || undefined,
      ads: q.get("gclid") || q.get("wbraid") || q.get("gbraid") ? true : undefined,
    });
    void fetch(`${API}/public/presence`, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
  };
  beat();
  const t = setInterval(beat, 25000);
  const onVisible = () => { if (document.visibilityState === "visible") beat(); };
  document.addEventListener("visibilitychange", onVisible);
  return () => { clearInterval(t); document.removeEventListener("visibilitychange", onVisible); };
}
