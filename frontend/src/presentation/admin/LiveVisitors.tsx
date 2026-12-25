"use client";

import { GlobeAltIcon } from "@heroicons/react/24/outline";
import { countryName, duration, flagSrc, pathLabel } from "@/lib/countries";
import { useLive } from "@/lib/live-store";
import { Badge, Card, cx } from "@/presentation/admin/primitives";

function Flag({ cc }: { cc: string | null }) {
  if (!cc || !/^[A-Za-z]{2}$/.test(cc)) {
    return (
      <span className="grid h-5 w-7 shrink-0 place-items-center rounded-[3px] bg-sand text-ink-soft">
        <GlobeAltIcon className="size-4" aria-hidden="true" />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={flagSrc(cc, 40)}
      srcSet={`${flagSrc(cc, 40)} 1x, ${flagSrc(cc, 80)} 2x`}
      width={28}
      height={20}
      alt=""
      loading="lazy"
      className="h-5 w-7 shrink-0 rounded-[3px] object-cover shadow-[0_0_0_1px_rgba(43,38,32,0.15)]"
    />
  );
}

/** الزوار على الموقع الآن: عدد حيّ، وكل زائر بعلم دولته وصفحته ومصدره، يتجدّد كل 5 ثوانٍ. */
export default function LiveVisitors() {
  const live = useLive();
  if (!live) {
    return (
      <Card className="mb-6">
        <div className="flex items-center gap-3 text-ink-soft">
          <h2 className="font-semibold text-ink">الزوار الآن</h2>
          <span className="animate-pulse text-[14px]">جارٍ رصد الزوار…</span>
        </div>
      </Card>
    );
  }

  return (
    <Card className="mb-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="font-semibold">الزوار الآن</h2>
        <p className="flex items-center gap-2" aria-live="polite">
          <span className="relative flex size-2.5" aria-hidden="true">
            {live.online > 0 && <span className="absolute inline-flex size-full animate-ping rounded-full bg-calm/50 motion-reduce:animate-none" />}
            <span className={cx("relative inline-flex size-2.5 rounded-full", live.online > 0 ? "bg-calm" : "bg-ink-soft/40")} />
          </span>
          <span className="text-[1.6rem] font-semibold leading-none tabular-nums">{live.online}</span>
          <span className="text-[14px] text-ink-soft">{live.online === 1 ? "زائر على الموقع" : "زوار على الموقع"}</span>
        </p>
        <p className="ms-auto text-[14px] text-ink-soft">
          آخر 24 ساعة: <b className="tabular-nums text-ink">{live.last_24h}</b> زيارة
        </p>
      </div>

      {live.visitors.length === 0 ? (
        <p className="mt-4 rounded-xl bg-sand/50 px-4 py-6 text-center text-[15px] text-ink-soft">
          لا زوار على الموقع في هذه اللحظة. سيظهر الزائر هنا فور دخوله، وتصلكِ إشعار.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-line/70">
          {live.visitors.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
              <Flag cc={v.country} />
              <span className="min-w-[7rem] font-medium">{countryName(v.country)}</span>
              <span className="text-[14px] text-ink-soft">{pathLabel(v.path)}</span>
              {v.is_ads && <Badge tone="bronze">إعلان Google</Badge>}
              {!v.is_ads && v.source && <Badge tone="neutral">{v.source}</Badge>}
              <span className="ms-auto text-[13px] tabular-nums text-ink-soft">{duration(v.seconds_on_site)}</span>
            </li>
          ))}
        </ul>
      )}

      {live.countries.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line/70 pt-3">
          <span className="text-[13px] text-ink-soft">أكثر الدول (24 ساعة):</span>
          {live.countries.map((c) => (
            <span key={c.country ?? "?"} className="inline-flex items-center gap-1.5 rounded-full bg-sand/70 py-1 pe-3 ps-2 text-[13px]">
              <Flag cc={c.country} />
              {countryName(c.country)}
              <b className="tabular-nums">{c.count}</b>
            </span>
          ))}
        </div>
      )}
    </Card>
  );
}
