"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { DEFAULT_RANGE, Range, loadRange, previous, saveRange } from "@/domain/admin/dateRange";

type Ctx = {
  range: Range;
  setRange: (r: Range) => void;
  /** "from=…&to=…" جاهزة للإلحاق بطلبات الـAPI (تدعم آخر ساعة/12 ساعة بصيغة ISO) */
  qs: string;
  /** نفس الصيغة للفترة السابقة، أو null إن كانت المقارنة مطفأة */
  prevQs: string | null;
};

const RangeCtx = createContext<Ctx | null>(null);

function rangeQs(r: { from: string; to: string; fromAt?: string; toAt?: string }): string {
  return `from=${encodeURIComponent(r.fromAt ?? r.from)}&to=${encodeURIComponent(r.toAt ?? r.to)}`;
}

export function DateRangeProvider({ children }: { children: React.ReactNode }) {
  // يُنشأ داخل اللوحة بعد التحقق من الدخول (عميل فقط) فلا تعارض مع الإرسال من الخادم.
  const [range, setState] = useState<Range>(() => (typeof window === "undefined" ? DEFAULT_RANGE : loadRange()));
  const setRange = useCallback((r: Range) => {
    setState(r);
    saveRange(r);
  }, []);

  const value = useMemo<Ctx>(() => {
    const p = range.compare ? previous(range) : null;
    return { range, setRange, qs: rangeQs(range), prevQs: p ? rangeQs(p) : null };
  }, [range, setRange]);

  return <RangeCtx.Provider value={value}>{children}</RangeCtx.Provider>;
}

export function useDateRange(): Ctx {
  const c = useContext(RangeCtx);
  if (!c) throw new Error("DateRangeProvider missing");
  return c;
}
