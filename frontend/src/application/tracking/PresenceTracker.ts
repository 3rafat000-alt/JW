import type { StoragePort } from "@/domain/ports/StoragePort";

const VISITOR_KEY = "jw_visitor";
const BEAT_MS = 25000;

/**
 * نبض الحضور: يخبر اللوحة أن زائراً على الموقع الآن (كل 25 ثانية والصفحة ظاهرة).
 * الخادم يسجّل بلد الزيارة فقط من ترويسة Cloudflare، ولا يخفز عنوان IP.
 */
export class PresenceTracker {
  constructor(
    private readonly apiBase: string,
    private readonly storage: StoragePort,
  ) {}

  private visitorId(): string {
    const existing = this.storage.getSession(VISITOR_KEY);
    if (existing) return existing;
    const id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now());
    this.storage.setSession(VISITOR_KEY, id);
    return id;
  }

  /** إحداثيات سمحت بها الزائرة سابقاً في هذا المتصفح (تُرسل مع كل نبضة لتظهر في «الزوار الآن»). */
  private geo(): { geo_lat?: number; geo_lng?: number; geo_accuracy?: number } {
    const raw = this.storage.get("jw_geo");
    if (!raw) return {};
    try {
      const g = JSON.parse(raw) as { lat?: number; lng?: number; accuracy?: number };
      if (typeof g.lat !== "number" || typeof g.lng !== "number") return {};
      if (!Number.isFinite(g.lat) || !Number.isFinite(g.lng)) return {};
      return {
        geo_lat: g.lat,
        geo_lng: g.lng,
        ...(typeof g.accuracy === "number" ? { geo_accuracy: g.accuracy } : {}),
      };
    } catch {
      return {};
    }
  }

  start(): () => void {
    if (typeof window === "undefined") return () => {};
    const beat = () => {
      if (document.visibilityState !== "visible") return;
      const q = new URLSearchParams(window.location.search);
      const body = JSON.stringify({
        visitor_id: this.visitorId(),
        path: window.location.pathname,
        source: q.get("utm_source") || undefined,
        ads: q.get("gclid") || q.get("wbraid") || q.get("gbraid") ? true : undefined,
        ...this.geo(),
      });
      void fetch(`${this.apiBase}/public/presence`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    };
    beat();
    const timer = setInterval(beat, BEAT_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") beat();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }
}
