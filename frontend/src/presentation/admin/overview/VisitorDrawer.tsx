"use client";

import { useEffect, useState } from "react";
import {
  CheckIcon, ClipboardDocumentIcon, MapPinIcon, PhoneArrowUpRightIcon, XMarkIcon,
} from "@heroicons/react/24/outline";
import { fmtDate } from "@/domain/admin/labels";
import { countryName, flagSrc, pathLabel } from "@/lib/countries";
import type { LiveVisitor } from "@/lib/live-store";
import { Badge, useToast } from "@/presentation/admin/primitives";
import { JourneyTimeline, earthUrl } from "@/presentation/admin/LiveVisitors";
import { maxScrollOf, pagesOf, utmOf } from "./helpers";

function Flag({ cc }: { cc: string | null }) {
  if (!cc || !/^[A-Za-z]{2}$/.test(cc)) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={flagSrc(cc, 40)} width={28} height={20} alt="" className="h-5 w-7 shrink-0 object-cover ring-1 ring-line" />;
}

/** درج جانبي بتفاصيل زائر واحد: الإذن، الإحداثيات، المصدر، الصفحات، ورحلة الأحداث كاملة. */
export default function VisitorDrawer({
  visitor, waNumber, onClose,
}: {
  visitor: LiveVisitor;
  waNumber: string | null;
  onClose: () => void;
}) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const v = visitor;
  const journey = v.journey ?? [];
  const utm = utmOf(journey);
  const pages = pagesOf(journey);
  const maxScroll = maxScrollOf(journey);
  const waDigits = (waNumber ?? "").replace(/\D+/g, "");
  const waHref = waDigits ? `https://wa.me/${waDigits}?text=${encodeURIComponent(`متابعة زائر #${v.id}`)}` : "/admin/whatsapp";

  async function copy() {
    if (!v.geo) return;
    const text = `${v.geo.lat.toFixed(6)}, ${v.geo.lng.toFixed(6)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast("ok", `نُسخت الإحداثيات: ${text}`);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast("err", "تعذّر النسخ — انسخيها يدويًا.");
    }
  }

  const rows: [string, string][] = [
    ["معرّف الزائر", `#${v.id}`],
    ["الدولة", countryName(v.country)],
    ["آخر صفحة", pathLabel(v.path)],
    ["المصدر", utm.source || v.source || (v.is_ads ? "إعلان Google" : "—")],
    ["الحملة", utm.campaign || (v.is_ads ? "إعلان Google" : "—")],
    ["كلمة البحث", utm.term || "—"],
    ["مدة الزيارة", `${v.seconds_on_site} ثانية`],
    ["الخمول", `${v.idle_seconds} ثانية`],
    ["عدد الصفحات", String(pages.length)],
    ["عدد الحركات", String(journey.length)],
    ["أقصى تمرير", maxScroll > 0 ? `${maxScroll}%` : "—"],
    ["حالة إذن الموقع", v.geo ? "سمحت بمشاركة موقعها" : "لم تشارك موقعها"],
  ];

  return (
    <>
      <div className="fixed inset-0 z-[84] bg-black/70" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`تفاصيل الزائر ${v.id}`}
        className="fixed inset-y-0 end-0 z-[85] flex w-full max-w-xl flex-col border-s border-[var(--adm-line-strong)] bg-[#0b0b0b] text-ink"
      >
        <header className="flex shrink-0 items-center gap-3 border-b border-line px-5 py-4">
          <Flag cc={v.country} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[1.05rem] font-bold text-ink">زائر #{v.id} · {countryName(v.country)}</h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-ink-soft">
              <Badge tone="success">على الموقع الآن</Badge>
              {v.is_ads && <Badge tone="bronze">إعلان Google</Badge>}
              <span>آخر صفحة: {pathLabel(v.path)}</span>
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="إغلاق تفاصيل الزائر" className="grid size-11 shrink-0 place-items-center border border-line text-ink-soft transition-colors hover:border-ink hover:text-ink">
            <XMarkIcon className="size-5" />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
          {/* حالة الإذن والإحداثيات */}
          <section className={v.geo ? "border border-line bg-[#111110] p-4" : "border border-dashed border-line p-4"}>
            <h3 className="mb-2 flex items-center gap-2 text-[14px] font-bold text-ink">
              <MapPinIcon className="size-5 text-[var(--adm-accent-soft)]" aria-hidden="true" />
              حالة الإذن والإحداثيات
            </h3>
            {v.geo ? (
              <>
                <p className="text-[13.5px] leading-7 text-ink-soft">
                  سمحت الزائرة بمشاركة موقعها التقريبي.
                  <b dir="ltr" className="ms-2 text-ink tabular-nums">{v.geo.lat.toFixed(6)}, {v.geo.lng.toFixed(6)}</b>
                  {v.geo.accuracy != null && <span> · دقة ±{v.geo.accuracy} م</span>}
                </p>
                {v.geo.at && <p className="mt-1 text-[12px] text-ink-soft">وقت المشاركة: {fmtDate(v.geo.at)}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <a href={earthUrl(v.geo.lat, v.geo.lng)} target="_blank" rel="noreferrer" className="adm-actionbtn">
                    <MapPinIcon className="size-4" aria-hidden="true" />فتح على Google Earth
                  </a>
                  <button type="button" onClick={copy} className="adm-actionbtn">
                    {copied ? <CheckIcon className="size-4" aria-hidden="true" /> : <ClipboardDocumentIcon className="size-4" aria-hidden="true" />}
                    {copied ? "نُسخت" : "نسخ الإحداثيات"}
                  </button>
                </div>
              </>
            ) : (
              <p className="text-[13.5px] leading-7 text-ink-soft">
                لم تشارك موقعها بعد — تظهر الإحداثيات فقط عندما تسمح الزائرة بذلك من نافذة الموقع. لا تُجمع من IP ولا من أي مصدر آخر.
              </p>
            )}
          </section>

          {/* ملخص الزائر */}
          <section>
            <h3 className="mb-2 text-[14px] font-bold text-ink">ملخص الزيارة</h3>
            <dl className="grid gap-x-6 gap-y-1 text-[13px] sm:grid-cols-2">
              {rows.map(([k, val]) => (
                <div key={k} className="flex min-h-9 items-center justify-between gap-3 border-b border-line/60 py-1">
                  <dt className="shrink-0 text-ink-soft">{k}</dt>
                  <dd className="min-w-0 truncate text-end font-semibold text-ink" title={val}>{val}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* الصفحات التي فتحها */}
          <section>
            <h3 className="mb-2 text-[14px] font-bold text-ink">الصفحات التي فتحها</h3>
            {pages.length === 0 ? (
              <p className="text-[13px] text-ink-soft">لم تُسجَّل صفحات بعد.</p>
            ) : (
              <ul className="flex flex-wrap gap-1.5">
                {pages.map((p) => (
                  <li key={p.path} className="inline-flex items-center gap-1.5 border border-line px-2.5 py-1 text-[12.5px]">
                    <span title={p.path}>{pathLabel(p.path)}</span>
                    <b className="tabular-nums text-[#FB7185]">×{p.count}</b>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* الرحلة الكاملة */}
          <section>
            <h3 className="mb-2 text-[14px] font-bold text-ink">رحلة الأحداث كاملة ({journey.length})</h3>
            <JourneyTimeline visitor={v} limit={80} />
          </section>

          {/* إجراء سريع */}
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            <a href={waHref} target={waDigits ? "_blank" : undefined} rel="noreferrer" className="adm-btn adm-btn--bronze adm-btn--sm">
              <PhoneArrowUpRightIcon className="size-4" aria-hidden="true" />بدء واتساب
            </a>
            <a href="/admin/visitors" className="adm-btn adm-btn--secondary adm-btn--sm">صفحة الزيارات الكاملة</a>
          </div>
        </div>
      </aside>
    </>
  );
}
