import type { Attribution } from "@/domain/chat/Chat";
import type { StoragePort } from "@/domain/ports/StoragePort";
import type { TrackingGateway } from "@/domain/ports/TrackingGateway";
import type { ConsentState, ReturningContact, TrackName, TrackParams } from "@/domain/tracking/Tracking";

const ATTR_KEY = "jw_attr";
const SESSION_KEY = "jw_session";
const PENDING_KEY = "jw_click_pending";
const WA_KEY = "jw_wa_at";
const REF_KEY = "jw_last_ref";
const REF_CODE_KEY = "jw_ref_code";
const REPEAT_WINDOW_MS = 30 * 24 * 3600 * 1000;

const KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "wbraid", "gbraid"] as const;

/** اسم الحدث لدى Google (مشغّل GTM) يختلف عن اسمه الداخلي: نقرة واتساب = send_whatsapp. */
const GTM_NAME: Partial<Record<TrackName, string>> = { whatsapp_click: "send_whatsapp" };

/**
 * مسؤول عن الإسناد (UTM/gclid)، جلسة المحادثة، وأحداث القياس (dataLayer + /public/events).
 * لا يعرف شيئًا عن React ولا عن تصميم الصفحة.
 */
export class AttributionTracker {
  constructor(
    private readonly storage: StoragePort,
    private readonly gateway: TrackingGateway,
    private readonly apiBase: string,
    private readonly getConsent: () => ConsentState | null,
  ) {}

  captureAttribution(): Attribution {
    if (typeof window === "undefined") return { utm: {} };
    const stored = this.storage.get(ATTR_KEY);
    const params = new URLSearchParams(window.location.search);
    const hasNew = KEYS.some((k) => params.get(k));
    if (stored && !hasNew) {
      try {
        return JSON.parse(stored) as Attribution;
      } catch {
        /* fallthrough */
      }
    }
    const g = (k: string) => params.get(k) || undefined;
    const consented = this.getConsent() === "granted";
    const ids = { gclid: g("gclid"), wbraid: g("wbraid"), gbraid: g("gbraid") };
    // معرّفات نقر الإعلان لا تُخزَّن ولا تُرسَل إلا بعد موافقة الزائرة؛ قبلها تُحفظ مؤقتاً في الجلسة فقط.
    if (!consented && (ids.gclid || ids.wbraid || ids.gbraid)) {
      this.storage.setSession(PENDING_KEY, JSON.stringify(ids));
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
    this.storage.set(ATTR_KEY, JSON.stringify(attr));
    return attr;
  }

  /** بعد الموافقة: تُدمج معرّفات النقر المؤقتة في الإسناد المحفوظ لتصل إلى التحويلات. */
  promoteClickIds(): void {
    const raw = this.storage.getSession(PENDING_KEY);
    if (!raw) return;
    try {
      const ids = JSON.parse(raw) as Pick<Attribution, "gclid" | "wbraid" | "gbraid">;
      const stored = this.storage.get(ATTR_KEY);
      const attr = stored ? (JSON.parse(stored) as Attribution) : { utm: {} };
      this.storage.set(ATTR_KEY, JSON.stringify({ ...attr, ...ids }));
      this.storage.removeSession(PENDING_KEY);
    } catch {
      /* ignore */
    }
  }

  /** هل تواصلت هذه الزائرة عبر واتساب خلال آخر 30 يومًا؟ وما رقم استشارتها الأخير؟ */
  returningContact(): ReturningContact {
    const at = Number(this.storage.get(WA_KEY) || 0);
    return { contacted: !!at && Date.now() - at < REPEAT_WINDOW_MS, ref: this.storage.get(REF_KEY) };
  }

  getSessionToken(): string | null {
    return this.storage.get(SESSION_KEY);
  }

  setSessionToken(token: string): void {
    this.storage.set(SESSION_KEY, token);
  }

  /** الرقم المرجعي للمحادثة الحالية (JW-XXXXXX) ليُربط زر واتساب المباشر بجلسة الموقع. */
  getRefCode(): string | null {
    return this.storage.get(REF_CODE_KEY);
  }

  setRefCode(ref: string): void {
    this.storage.set(REF_CODE_KEY, ref);
  }

  track(event: TrackName, params: TrackParams = {}): void {
    if (typeof window === "undefined") return;
    const a = this.captureAttribution();
    const merged: TrackParams = {
      ...params,
      utm_source: a.utm.source,
      utm_medium: a.utm.medium,
      utm_campaign: a.utm.campaign,
      // الكلمة والمجموعة الإعلانية مع كل حدث (لا مع المحادثات فقط) لنعرف أي كلمة جلبت زواراً لم يتواصلوا.
      utm_term: a.utm.term,
      utm_content: a.utm.content,
      gclid: a.gclid,
    };
    // العميلة العائدة (تواصلت خلال 30 يوماً) لا تُحتسب تحويلاً جديداً: يُدفع لها اسم آخر لا يرتبط بوسم التحويل.
    let gtmName: string = GTM_NAME[event] ?? event;
    if (event === "whatsapp_click") {
      if (this.returningContact().contacted) {
        gtmName = "send_whatsapp_repeat";
        merged.repeat = true;
      } else {
        this.storage.set(WA_KEY, String(Date.now()));
      }
    }
    if (typeof params.consultation_id === "string") this.storage.set(REF_KEY, params.consultation_id);

    this.gateway.push({ event: gtmName, ...merged });

    try {
      const visitorId = this.storage.getSession("jw_visitor");
      const body = JSON.stringify({
        event,
        session_token: this.getSessionToken() ?? undefined,
        ...(visitorId ? { visitor_id: visitorId } : {}),
        params: merged,
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(`${this.apiBase}/public/events`, new Blob([body], { type: "application/json" }));
      } else {
        void fetch(`${this.apiBase}/public/events`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      /* tracking must never break the page */
    }
  }
}
