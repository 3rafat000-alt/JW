"use client";
import { useSyncExternalStore } from "react";
import { get } from "@/infrastructure/admin/AdminHttpClient";

export type LiveGeo = { lat: number; lng: number; accuracy?: number | null; at?: string | null };
export type LiveJourneyEvent = { event: string; params?: Record<string, unknown> | null; at?: string | null };
export type LiveVisitor = {
  id: string; country: string | null; path: string; source: string | null; is_ads: boolean;
  seconds_on_site: number; idle_seconds: number; geo?: LiveGeo | null; journey?: LiveJourneyEvent[];
};
export type LiveFeedItem = {
  visitor: string; country: string | null; event: string;
  params?: Record<string, unknown> | null; at?: string | null;
};
export type LiveLocation = {
  id: string; country: string | null; path: string;
  lat: number; lng: number; accuracy?: number | null; at?: string | null; seen_at?: string | null;
};
export type LiveSnapshot = {
  online: number; last_24h: number; prev_24h?: number; geo_shared?: number; visitors: LiveVisitor[];
  countries: { country: string | null; count: number }[]; locations?: LiveLocation[];
  feed?: LiveFeedItem[];
};

/** مخزن واحد لحالة الزوار الأحياء: استطلاع واحد كل 5 ثوانٍ يخدم البطاقة وإشعارات اللوحة معاً. */
let snapshot: LiveSnapshot | null = null;
const listeners = new Set<() => void>();
const seen = new Set<string>();
let seeded = false;

function emit() { listeners.forEach((l) => l()); }

export function startLive(onNew: (v: LiveVisitor) => void, every = 5000): () => void {
  let stopped = false;
  const tick = async () => {
    if (stopped || document.hidden) return;
    try {
      const s = await get<LiveSnapshot>("/admin/live");
      if (stopped) return;
      // أول تحميل يُرسي الأساس فقط (لا نُشعر بزوار موجودين أصلاً).
      for (const v of s.visitors) {
        if (!seen.has(v.id)) { seen.add(v.id); if (seeded) onNew(v); }
      }
      seeded = true;
      snapshot = s;
      emit();
    } catch { /* نكرر في الدورة التالية */ }
  };
  void tick();
  const t = setInterval(tick, every);
  const onVisible = () => { if (!document.hidden) void tick(); };
  document.addEventListener("visibilitychange", onVisible);
  return () => { stopped = true; clearInterval(t); document.removeEventListener("visibilitychange", onVisible); };
}

export function useLive(): LiveSnapshot | null {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; },
    () => snapshot,
    () => null,
  );
}
