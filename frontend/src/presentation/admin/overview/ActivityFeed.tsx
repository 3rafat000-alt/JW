"use client";

import Link from "next/link";
import { ArrowTopRightOnSquareIcon, MapPinIcon } from "@heroicons/react/24/outline";
import { eventSummary, eventTitle, fmtDate } from "@/domain/admin/labels";
import { countryName, flagSrc } from "@/lib/countries";
import type { LiveFeedItem } from "@/lib/live-store";
import { Badge, EmptyState, cx } from "@/presentation/admin/primitives";
import { earthUrl } from "@/presentation/admin/LiveVisitors";
import { feedEvent } from "./helpers";

function Flag({ cc }: { cc: string | null }) {
  if (!cc || !/^[A-Za-z]{2}$/.test(cc)) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={flagSrc(cc, 40)} width={28} height={20} alt="" className="h-5 w-7 shrink-0 object-cover ring-1 ring-line" />;
}

/** جدول النشاط المختصر: أحدث الأحداث المطابقة للفلاتر (قمع التحويل + الفترة + حالة الموقع + الصفحة + البحث). */
export default function ActivityFeed({
  items, hasAny, onReset,
}: {
  items: LiveFeedItem[];
  hasAny: boolean;
  onReset: () => void;
}) {
  if (items.length === 0) {
    return hasAny ? (
      <EmptyState
        title="لا أحداث تطابق الفلترة الحالية"
        text="جرّبي مرحلة أخرى من قمع التحويل أو غيّر الفترة/حالة الموقع/الصفحة أو امسحي البحث."
        action={<button type="button" onClick={onReset} className="adm-btn adm-btn--secondary adm-btn--sm">إعادة ضبط الفلاتر</button>}
      />
    ) : (
      <EmptyState
        title="لا حركة مسجّلة بعد"
        text="ستظهر هنا أول صفحة يفتحها أول زائر، ثم كل تمرير ونقر ومحادثة وانتقال إلى واتساب."
      />
    );
  }

  return (
    <div>
      <div className="hidden grid-cols-[1fr_2fr_1.4fr_5.5rem] gap-3 border-b border-line pb-2 text-[11.5px] font-bold text-ink-soft sm:grid">
        <span>الحدث</span>
        <span>التفاصيل</span>
        <span>الزائر</span>
        <span className="text-end">الوقت</span>
      </div>
      <ul className="divide-y divide-line/70">
        {items.map((e, i) => {
          const ev = feedEvent(e);
          const summary = eventSummary(ev);
          const geo = e.params && e.params.geo_lat != null && e.params.geo_lng != null
            ? { lat: Number(e.params.geo_lat), lng: Number(e.params.geo_lng) }
            : null;
          return (
            <li key={`${e.visitor}-${e.at ?? ""}-${i}`} className="py-2.5 text-[13px]">
              <div className="grid gap-x-3 gap-y-1 sm:grid-cols-[1fr_2fr_1.4fr_5.5rem] sm:items-center">
                <span className={cx("font-bold", e.event.startsWith("whatsapp") ? "text-[#FB7185]" : "text-ink")}>{eventTitle(ev)}</span>
                <span className="min-w-0 break-words text-ink-soft">
                  {summary || "—"}
                  {geo && (
                    <a
                      href={earthUrl(geo.lat, geo.lng)}
                      target="_blank"
                      rel="noreferrer"
                      dir="ltr"
                      className="ms-2 inline-flex items-center gap-1 text-[12px] font-semibold text-[#FB7185] hover:underline"
                    >
                      <MapPinIcon className="size-3.5" aria-hidden="true" />
                      {geo.lat.toFixed(4)}, {geo.lng.toFixed(4)}
                    </a>
                  )}
                </span>
                <span className="inline-flex min-w-0 items-center gap-2 text-ink-soft">
                  <Flag cc={e.country} />
                  <span className="truncate">{countryName(e.country)}</span>
                  <Badge tone="neutral">#{e.visitor.slice(0, 4)}</Badge>
                </span>
                <span className="text-[12px] tabular-nums text-ink-soft sm:text-end">{e.at ? fmtDate(e.at) : "—"}</span>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-[12.5px] text-ink-soft">
        <span>تُحدَّث تلقائياً كل 5 ثوانٍ — آخر ساعتين.</span>
        <Link href="/admin/visitors" className="inline-flex items-center gap-1.5 font-semibold text-[#FB7185] hover:underline">
          صفحة الحركة الكاملة <ArrowTopRightOnSquareIcon className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
