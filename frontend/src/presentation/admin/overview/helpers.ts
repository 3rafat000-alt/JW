import type { LiveFeedItem, LiveVisitor } from "@/lib/live-store";

export type GeoFilter = "all" | "located" | "unlocated";
export type StageFilter = "all" | "visits" | "chats" | "whatsapp";
export type Bounds = { from: number; to: number };

/** حدود الفترة بالمللي ثانية: يدعم الفترات بالساعات (fromAt/toAt) والفترات اليومية. */
export function rangeBounds(range: { from: string; to: string; fromAt?: string; toAt?: string }): Bounds {
  if (range.fromAt && range.toAt) {
    return { from: Date.parse(range.fromAt), to: Date.parse(range.toAt) };
  }
  const [fy, fm, fd] = range.from.split("-").map(Number);
  const [ty, tm, td] = range.to.split("-").map(Number);
  return {
    from: new Date(fy, fm - 1, fd, 0, 0, 0, 0).getTime(),
    to: new Date(ty, tm - 1, td, 23, 59, 59, 999).getTime(),
  };
}

export function inRange(at: string | null | undefined, b: Bounds): boolean {
  if (!at) return true;
  const ms = Date.parse(at);
  return Number.isFinite(ms) ? ms >= b.from && ms <= b.to : true;
}

export function journeyInRange(v: LiveVisitor, b: Bounds) {
  return (v.journey ?? []).filter((e) => inRange(e.at, b));
}

export function visitorMatchesStage(journey: LiveVisitor["journey"], stage: StageFilter): boolean {
  if (stage === "all" || stage === "visits") return true;
  const list = journey ?? [];
  if (stage === "chats") {
    return list.some((e) => e.event.startsWith("chat") || (e.event === "cta_click" && (e.params as Record<string, unknown> | undefined)?.target === "chat"));
  }
  return list.some((e) => e.event.startsWith("whatsapp"));
}

export function feedMatchesStage(e: LiveFeedItem, stage: StageFilter): boolean {
  if (stage === "all") return true;
  if (stage === "chats") return e.event.startsWith("chat");
  if (stage === "whatsapp") return e.event.startsWith("whatsapp");
  return ["page_view", "scroll_depth", "cta_click", "geolocation"].includes(e.event);
}

export function matchesText(values: (string | null | undefined)[], query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return values.filter(Boolean).join(" ").toLowerCase().includes(q);
}

export function visitorMatchesPage(v: LiveVisitor, journey: LiveVisitor["journey"], page: string): boolean {
  if (!page) return true;
  if (v.path === page) return true;
  return (journey ?? []).some((e) => (e.params as Record<string, unknown> | undefined)?.page_path === page);
}

export function feedMatchesPage(e: LiveFeedItem, page: string): boolean {
  if (!page) return true;
  return (e.params as Record<string, unknown> | undefined)?.page_path === page;
}

export function feedEvent(e: LiveFeedItem) {
  return { event: e.event, params: e.params ?? undefined, created_at: e.at ?? undefined };
}

/** المصدر/الحملة/الكلمة من معطيات أحداث الزائر (يضيفها AttributionTracker لكل حدث). */
export function utmOf(journey: LiveVisitor["journey"]): { source?: string; campaign?: string; term?: string } {
  const out: { source?: string; campaign?: string; term?: string } = {};
  for (const e of journey ?? []) {
    const p = (e.params ?? {}) as Record<string, unknown>;
    if (!out.source && typeof p.utm_source === "string") out.source = p.utm_source;
    if (!out.campaign && typeof p.utm_campaign === "string") out.campaign = p.utm_campaign;
    if (!out.term && typeof p.utm_term === "string") out.term = p.utm_term;
  }
  return out;
}

/** الصفحات التي فتحها الزائر مع عدد كل صفحة (من أحداث page_view). */
export function pagesOf(journey: LiveVisitor["journey"]): { path: string; count: number }[] {
  const map: Record<string, number> = {};
  for (const e of journey ?? []) {
    if (e.event !== "page_view") continue;
    const p = (e.params as Record<string, unknown> | undefined)?.page_path;
    if (typeof p === "string" && p) map[p] = (map[p] ?? 0) + 1;
  }
  return Object.entries(map).sort((a, b) => b[1] - a[1]).map(([path, count]) => ({ path, count }));
}

export function maxScrollOf(journey: LiveVisitor["journey"]): number {
  let max = 0;
  for (const e of journey ?? []) {
    if (e.event !== "scroll_depth") continue;
    const pct = Number((e.params as Record<string, unknown> | undefined)?.percent);
    if (Number.isFinite(pct)) max = Math.max(max, pct);
  }
  return max;
}
