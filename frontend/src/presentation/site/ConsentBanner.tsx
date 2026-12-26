"use client";

import { useEffect, useState } from "react";
import { consentManager } from "@/infrastructure/container";

/** شريط موافقة هادئ: خياران متساويان في الظهور، لا يحجب المحتوى ولا المحادثة. */
export default function ConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(consentManager.current() === null), 0);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  const choose = (state: "granted" | "denied") => {
    consentManager.choose(state);
    setVisible(false);
  };
  const btn = "min-h-[44px] flex-1 px-4 text-[0.95rem] font-semibold transition-colors";

  return (
    <div
      role="dialog"
      aria-label="الموافقة على ملفات الارتباط والقياس"
      className="fixed inset-x-3 bottom-[5.75rem] z-[var(--jw-z-banner)] mx-auto max-w-xl border border-line bg-paper p-3.5 md:bottom-6"
    >
      <p className="text-[0.9rem] leading-[1.65] text-ink">
        نقيس زيارات إعلانات Google لنحسّن خدمتنا، ولا يحدث ذلك إلا بموافقتكِ، ويمكنكِ الرفض ومتابعة الموقع كاملاً.{" "}
        <a href="/privacy" className="font-semibold text-[#e36a7e] underline underline-offset-4">
          سياسة الخصوصية
        </a>
      </p>
      <div className="mt-2.5 flex gap-2.5">
        <button type="button" onClick={() => choose("granted")} className={`${btn} bg-[#c84458] text-white hover:bg-[#a52b40]`}>
          أوافق
        </button>
        <button type="button" onClick={() => choose("denied")} className={`${btn} border border-line bg-transparent text-ink hover:bg-sand`}>
          لا، شكراً
        </button>
      </div>
    </div>
  );
}
