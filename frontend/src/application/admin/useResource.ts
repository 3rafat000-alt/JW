"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type State<T> = { key: string; data: T | null; error: string | null; staleError: string | null };

/**
 * تحميل مورد من الـ API مع حالات واضحة:
 * - `loading`: أول تحميل للمفتاح الحالي (لا بيانات بعد)
 * - `error`: فشل بلا بيانات معروضة → تُعرض شاشة الخطأ
 * - `staleError`: فشل تحديث دوري/لاحق مع بقاء بيانات سابقة → تُعرض شارة «قديمة» بلا إسقاط الشاشة
 * - `every`: استقصاء دوري يتوقف حين يكون التبويب مخفيًا
 */
export function useResource<T>(fn: () => Promise<T>, deps: unknown[] = [], every?: number) {
  const depKey = JSON.stringify(deps);
  const [version, setVersion] = useState(0);
  const [tick, setTick] = useState(0);
  const [st, setSt] = useState<State<T>>({ key: "", data: null, error: null, staleError: null });
  const fnRef = useRef(fn);

  useEffect(() => {
    fnRef.current = fn;
  });

  const key = `${depKey}|${version}`;

  useEffect(() => {
    let live = true;
    fnRef.current().then(
      (data) => {
        if (live) setSt({ key, data, error: null, staleError: null });
      },
      (e) => {
        if (!live) return;
        const msg = e instanceof Error ? e.message : "حدث خطأ";
        setSt((s) =>
          s.data && s.key === key
            ? { ...s, staleError: msg }
            : { key, data: s.data, error: msg, staleError: null },
        );
      },
    );
    return () => {
      live = false;
    };
  }, [key, tick]);

  useEffect(() => {
    if (!every) return;
    const timer = setInterval(() => {
      if (!document.hidden) setTick((x) => x + 1);
    }, every);
    return () => clearInterval(timer);
  }, [every]);

  // زر «تحديث» في الترويسة: يطلق حدثاً عاماً فيعيد كل الموارد تحديث نفسها.
  useEffect(() => {
    const onRefresh = () => setTick((x) => x + 1);
    window.addEventListener("jw:admin-refresh", onRefresh);
    return () => window.removeEventListener("jw:admin-refresh", onRefresh);
  }, []);

  const setData = useCallback(
    (d: T | ((prev: T | null) => T)) =>
      setSt((s) => ({
        ...s,
        data: typeof d === "function" ? (d as (p: T | null) => T)(s.data) : d,
        error: null,
        staleError: null,
      })),
    [],
  );

  return {
    data: st.data,
    error: st.error,
    staleError: st.staleError,
    loading: st.key !== key,
    setData,
    reload: () => setVersion((v) => v + 1),
    refresh: async () => setTick((x) => x + 1),
  };
}
