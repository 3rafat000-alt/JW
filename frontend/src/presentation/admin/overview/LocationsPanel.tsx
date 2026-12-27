"use client";

import { useState } from "react";
import { CheckIcon, ClipboardDocumentIcon, MapPinIcon, PhoneArrowUpRightIcon } from "@heroicons/react/24/outline";
import { fmtAgo, fmtDate } from "@/domain/admin/labels";
import { countryName, flagSrc, pathLabel } from "@/lib/countries";
import type { LiveLocation } from "@/lib/live-store";
import { Badge, EmptyState, useToast } from "@/presentation/admin/primitives";
import { earthUrl } from "@/presentation/admin/LiveVisitors";
import type { GeoFilter } from "./helpers";

function Flag({ cc }: { cc: string | null }) {
  if (!cc || !/^[A-Za-z]{2}$/.test(cc)) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={flagSrc(cc, 40)} width={28} height={20} alt="" className="h-5 w-7 shrink-0 object-cover ring-1 ring-line" />;
}

/** الجدول المساند: الزوار الذين شاركوا موقعهم (24 ساعة) مع إجراءات سريعة. */
export default function LocationsPanel({
  locations, waNumber, geoFilter,
}: {
  locations: LiveLocation[];
  waNumber: string | null;
  geoFilter: GeoFilter;
}) {
  const toast = useToast();
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(l: LiveLocation) {
    const text = `${l.lat.toFixed(6)}, ${l.lng.toFixed(6)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(`${l.id}-${l.at ?? ""}`);
      toast("ok", `نُسخت الإحداثيات: ${text}`);
      setTimeout(() => setCopied(null), 2500);
    } catch {
      toast("err", "تعذّر النسخ — انسخيها يدويًا.");
    }
  }

  const waDigits = (waNumber ?? "").replace(/\D+/g, "");

  if (geoFilter === "unlocated") {
    return (
      <EmptyState
        title="اخترت «بدون إحداثيات»"
        text="هذا الجدول خاص بمن شاركن موقعهن؛ أزيلي الفلتر لعرضهن."
      />
    );
  }

  if (locations.length === 0) {
    return (
      <EmptyState
        title="لم يشارك أحد موقعه بعد"
        text="تظهر الإحداثيات هنا فقط عندما تسمح الزائرة بذلك من نافذة الموقع. لا تُجمع من IP ولا من أي مصدر آخر."
      />
    );
  }

  return (
    <div>
      <div className="hidden grid-cols-[minmax(0,1fr)_7.5rem] gap-2 border-b border-line pb-2 text-[11.5px] font-bold text-ink-soft sm:grid">
        <span>الزائر والصفحة</span>
        <span className="text-end">الوقت النسبي</span>
      </div>
      <ul className="divide-y divide-line/70">
        {locations.map((l) => {
          const key = `${l.id}-${l.at ?? ""}`;
          const waHref = waDigits ? `https://wa.me/${waDigits}?text=${encodeURIComponent(`متابعة زائر #${l.id}`)}` : "/admin/whatsapp";
          return (
            <li key={key} className="py-3">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <Flag cc={l.country} />
                <span className="font-bold text-ink">{l.id.slice(0, 4)}</span>
                <span className="text-[13px] font-semibold">{countryName(l.country)}</span>
                <Badge tone="neutral">{pathLabel(l.path)}</Badge>
                {l.accuracy != null && <Badge tone="bronze">±{l.accuracy} م</Badge>}
                <span className="ms-auto text-[12px] text-ink-soft" title={l.at ? fmtDate(l.at) : undefined}>{fmtAgo(l.at ?? l.seen_at)}</span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-ink-soft">
                <span dir="ltr" className="font-semibold tabular-nums text-ink">{l.lat.toFixed(5)}, {l.lng.toFixed(5)}</span>
                {l.at && <span>· {fmtDate(l.at)}</span>}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => copy(l)}
                  className="adm-actionbtn"
                  title="نسخ الإحداثيات"
                >
                  {copied === key ? <CheckIcon className="size-4 text-[var(--adm-accent-soft)]" aria-hidden="true" /> : <ClipboardDocumentIcon className="size-4" aria-hidden="true" />}
                  {copied === key ? "نُسخت" : "نسخ"}
                </button>
                <a href={earthUrl(l.lat, l.lng)} target="_blank" rel="noreferrer" className="adm-actionbtn" title="فتح على Google Earth">
                  <MapPinIcon className="size-4" aria-hidden="true" />خريطة
                </a>
                <a
                  href={waHref}
                  target={waDigits ? "_blank" : undefined}
                  rel="noreferrer"
                  className="adm-actionbtn"
                  title={waDigits ? "فتح محادثة واتساب لمتابعة الزائر" : "فتح صفحة ربط واتساب"}
                >
                  <PhoneArrowUpRightIcon className="size-4" aria-hidden="true" />بدء واتساب
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
