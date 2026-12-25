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
