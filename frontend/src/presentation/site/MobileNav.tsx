"use client";

import { useEffect, useRef, useState } from "react";
import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";
import { ChatButton, WhatsAppButton } from "@/presentation/site/Buttons";

const LINKS = [
  { href: "#services", label: "الأقسام" },
  { href: "#values", label: "لماذا نهلى" },
  { href: "#about", label: "عن الشيخة" },
  { href: "#method", label: "كيف نبدأ" },
  { href: "#faq", label: "أسئلة شائعة" },
];

/** قائمة التنقل للجوال: فتح/إغلاق هادئ مع دعم لوحة المفاتيح وإغلاق عند اختيار رابط. */
export default function MobileNav() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    panelRef.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="jw-mobile-nav"
        aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
        className="grid size-11 place-items-center border border-line text-ink transition-colors hover:bg-sand"
      >
        {open ? <XMarkIcon className="size-5" aria-hidden="true" /> : <Bars3Icon className="size-5" aria-hidden="true" />}
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="إغلاق القائمة"
            tabIndex={-1}
            className="fixed inset-0 top-[4.5rem] z-[var(--jw-z-header)] cursor-default bg-black/30"
            onClick={() => setOpen(false)}
          />
          <div
            id="jw-mobile-nav"
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-label="قائمة التنقل"
            className="fixed inset-x-0 top-[4.5rem] z-[calc(var(--jw-z-header)+1)] border-b border-line bg-paper px-5 pb-6 pt-4 outline-none"
          >
            <nav aria-label="التنقل الرئيسي للجوال">
              <ul className="divide-y divide-line">
                {LINKS.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="flex min-h-14 items-center justify-between text-[1.05rem] font-semibold text-ink transition-colors hover:text-[#E50046]"
                    >
                      {item.label}
                      <span aria-hidden="true" className="text-ink-soft">←</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mt-5 grid gap-2.5">
              <WhatsAppButton label="اكتبي لي على واتساب" source="mobile_nav" />
              <ChatButton label="احكي لي هنا بهدوء" source="mobile_nav" />
            </div>
            <p className="mt-4 text-[0.85rem] leading-6 text-ink-soft">
              للنساء فقط · سرّية تامة · بلا وعود ولا ضغط
            </p>
          </div>
        </>
      )}
    </div>
  );
}
