"use client";

import { useEffect, useState } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import type { ConsentState } from "@/domain/tracking/Tracking";
import { attributionTracker, consentManager } from "@/infrastructure/container";
import { WhatsAppButton } from "@/presentation/site/Buttons";

/** للعميلة التي تواصلت سابقاً: لا تبدأ من جديد، تكمل محادثتها على واتساب برقم استشارتها. */
export default function ReturningBanner() {
  const [ref, setRef] = useState<string | null | undefined>(undefined);
  const [consent, setConsent] = useState<ConsentState | null>(null);
  useEffect(() => {
    let hidden = false;
    try {
      hidden = sessionStorage.getItem("jw_returning_hidden") === "1";
    } catch {
      /* ignore */
    }
    const r = attributionTracker.returningContact();
    // يُقرأ التخزين بعد التركيب فقط (لا تطابق مع HTML الخادم)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRef(!hidden && r.contacted ? (r.ref ?? null) : undefined);
    // لا يظهر بانر العودة فوق شريط الموافقة أبداً: ننتظر قرار الموافقة أولاً.
    setConsent(consentManager.current());
    const onConsent = (e: Event) => setConsent((e as CustomEvent<ConsentState>).detail);
    window.addEventListener("jw:consent", onConsent);
    return () => window.removeEventListener("jw:consent", onConsent);
  }, []);

  if (ref === undefined || consent === null) return null;

  return (
    <div
      role="region"
      aria-label="عودة عميلة"
      className="fixed inset-x-3 bottom-[5.75rem] z-[var(--jw-z-banner)] mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-line bg-paper p-3 shadow-[var(--jw-shadow-lift)] md:bottom-6"
    >
      <p className="min-w-0 flex-1 text-[0.95rem] leading-6 text-ink">
        أهلاً بعودتكِ 🤍 تواصلتِ معنا من قبل، فلا حاجة لبدء من جديد.
        {ref ? (
          <>
            {" "}
            رقم استشارتكِ <b dir="ltr">{ref}</b>.
          </>
        ) : null}
      </p>
      <WhatsAppButton label="تابعي على واتساب" source="returning" className="!min-h-11 shrink-0 !px-4 !text-[0.95rem]" />
      <button
        type="button"
        aria-label="إغلاق"
        className="grid size-11 shrink-0 place-items-center rounded-xl text-ink-soft hover:bg-sand"
        onClick={() => {
          try {
            sessionStorage.setItem("jw_returning_hidden", "1");
          } catch {
            /* ignore */
          }
          setRef(undefined);
        }}
      >
        <XMarkIcon className="size-5" />
      </button>
    </div>
  );
}
