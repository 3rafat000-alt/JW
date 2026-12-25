"use client";
import { useSyncExternalStore } from "react";
import { get } from "@/infrastructure/admin/AdminHttpClient";

export type LiveVisitor = {
  id: string; country: string | null; path: string; source: string | null; is_ads: boolean;
  seconds_on_site: number; idle_seconds: number;
};
export type LiveSnapshot = {
  online: number; last_24h: number; visitors: LiveVisitor[]; countries: { country: string | null; count: number }[];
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
