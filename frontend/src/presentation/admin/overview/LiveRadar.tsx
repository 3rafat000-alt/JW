"use client";

import Link from "next/link";
import { ChevronLeftIcon, SignalIcon } from "@heroicons/react/24/outline";
import { eventSummary, eventTitle } from "@/domain/admin/labels";
import { countryName, flagSrc, pathLabel } from "@/lib/countries";
import type { LiveVisitor } from "@/lib/live-store";
import { Badge, cx } from "@/presentation/admin/primitives";
import { inRange, journeyInRange, type Bounds } from "./helpers";

function Flag({ cc }: { cc: string | null }) {
  if (!cc || !/^[A-Za-z]{2}$/.test(cc)) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={flagSrc(cc, 40)} width={28} height={20} alt="" className="h-5 w-7 shrink-0 object-cover ring-1 ring-line" />;
}

/** رادار الزوار اللحظي: كل زائر على الموقع الآن — الضغط على أي زائر يفتح درج تفاصيله. */
export default function LiveRadar({
  visitors, totalOnline, bounds, onOpen, hasFilters, onReset,
}: {
  visitors: LiveVisitor[];
  totalOnline: number;
  bounds: Bounds;
  onOpen: (v: LiveVisitor) => void;
  hasFilters: boolean;
  onReset: () => void;
}) {
  if (visitors.length === 0) {
    const activeNow = inRange(new Date().toISOString(), bounds);
    return (
      <div className="flex flex-col items-center gap-3 border border-dashed border-line px-5 py-10 text-center">
        <span className="relative grid size-16 place-items-center border border-line bg-[#111110] text-ink-soft" aria-hidden="true">
          {totalOnline > 0 && <span className="absolute inset-0 animate-ping border border-[#E11D48]/50 motion-reduce:animate-none" />}
          <SignalIcon className="size-8" />
        </span>
        <p className="text-[15px] font-bold text-ink">
          {totalOnline === 0 ? "لا زوار على الموقع الآن" : !activeNow ? "لا زوار في الفترة المختارة" : "لا زوار يطابقون الفلاتر"}
        </p>
        <p className="max-w-md text-[13px] leading-7 text-ink-soft">
          {totalOnline === 0
            ? "يظهر الزائر هنا خلال ثوانٍ من دخوله (نبضة كل 25 ثانية، متصل خلال آخر 70 ثانية). تُظهر الإحداثيات فقط عندما تسمح الزائرة بذلك عند الزيارة."
            : !activeNow
              ? "غيّري الفترة من شريط الفلترة أعلاه لتشاهدي الزوار في وقت آخر."
              : "جرّبي إلغاء مرحلة القمع أو تغيير حالة الموقع أو البحث."}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {totalOnline === 0 && (
            <Link href="/admin/visitors" className="adm-btn adm-btn--secondary adm-btn--sm">صفحة اختبار ومعاينة التتبع</Link>
          )}
          {totalOnline > 0 && hasFilters && (
            <button type="button" onClick={onReset} className="adm-btn adm-btn--secondary adm-btn--sm">إعادة ضبط الفلاتر</button>
          )}
        </div>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-line/70">
      {visitors.map((v) => {
        const journey = journeyInRange(v, bounds);
        const latest = journey[0];
        const ev = latest ? { event: latest.event, params: latest.params ?? undefined } : null;
        const hasGeo = !!v.geo;
        return (
          <li key={v.id}>
            <button
              type="button"
              onClick={() => onOpen(v)}
              className="flex w-full flex-wrap items-center gap-x-3 gap-y-1.5 py-3 text-start transition-colors hover:bg-[#121211]"
              aria-label={`عرض تفاصيل الزائر ${v.id} — ${countryName(v.country)}`}
            >
              <span className="relative flex size-2.5 shrink-0" aria-hidden="true">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#E11D48]/50 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2.5 rounded-full bg-[#E11D48]" />
              </span>
              <Flag cc={v.country} />
              <span className="min-w-[6.5rem] font-bold text-ink">{countryName(v.country)}</span>
              <span className="text-[13px] text-ink-soft">{pathLabel(v.path)}</span>
              {v.is_ads && <Badge tone="bronze">إعلان Google</Badge>}
              {!v.is_ads && v.source && <Badge tone="neutral">{v.source}</Badge>}
              {hasGeo ? <Badge tone="success">شارك موقعه</Badge> : <Badge tone="neutral">بدون موقع</Badge>}
              <Badge tone="neutral">{journey.length} حركة</Badge>
              <span className="ms-auto inline-flex items-center gap-2 text-[12px] tabular-nums text-ink-soft">
                <span title="مدة الزيارة">{v.seconds_on_site} ث</span>
                <span aria-hidden="true">·</span>
                <span title="آخر نشاط">آخر نشاط منذ {v.idle_seconds} ثانية</span>
                <ChevronLeftIcon className="size-4 shrink-0 text-ink-soft" aria-hidden="true" />
              </span>
              <span className={cx("block w-full text-[12.5px] leading-6", latest ? "text-ink-soft" : "text-ink-soft/60")}>
                {latest && ev
                  ? <>آخر حركة: <b className="text-ink">{eventTitle(ev)}</b>{eventSummary(ev) ? ` — ${eventSummary(ev)}` : ""}</>
                  : "لم تُسجَّل حركات في هذه الفترة بعد."}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
