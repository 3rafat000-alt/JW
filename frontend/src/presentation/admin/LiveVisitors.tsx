"use client";

import { GlobeAltIcon, MapPinIcon } from "@heroicons/react/24/outline";
import { countryName, duration, flagSrc, pathLabel } from "@/lib/countries";
import { useLive } from "@/lib/live-store";
import { fmtAgo } from "@/domain/admin/labels";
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

export function MapLink({ lat, lng, className = "" }: { lat: number; lng: number; className?: string }) {
  return (
    <a
      href={`https://www.google.com/maps?q=${lat},${lng}`}
      target="_blank"
      rel="noreferrer"
      dir="ltr"
      className={cx("inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-[13px] font-medium text-calm-deep transition-colors hover:bg-sand", className)}
    >
      <MapPinIcon className="size-4 shrink-0" aria-hidden="true" />
      {lat.toFixed(5)}, {lng.toFixed(5)}
    </a>
  );
}

/** الزوار على الموقع الآن: عدد حيّ، وكل زائر بعلم دولته وصفحته ومصدره، وإحداثياته إن شاركها. */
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

  const located = live.locations ?? [];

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
              {v.geo && (
                <a
                  href={`https://www.google.com/maps?q=${v.geo.lat},${v.geo.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  dir="ltr"
                  className="inline-flex min-h-9 items-center gap-1 rounded-full bg-calm-wash px-2.5 text-[12px] font-medium text-calm-deep hover:bg-calm-wash/70"
                  title="موقع الزائر التقريبي (بسماح منه)"
                >
                  <MapPinIcon className="size-3.5" aria-hidden="true" />
                  {v.geo.lat.toFixed(4)}, {v.geo.lng.toFixed(4)}
                </a>
              )}
              <span className="ms-auto text-[13px] tabular-nums text-ink-soft">{duration(v.seconds_on_site)}</span>
            </li>
          ))}
        </ul>
      )}

      {located.length > 0 && (
        <div className="mt-4 border-t border-line/70 pt-3.5">
          <p className="mb-2 text-[13px] font-semibold text-ink-soft">أحدث الزوار الذين شاركوا موقعهم (24 ساعة)</p>
          <ul className="divide-y divide-line/60">
            {located.slice(0, 6).map((l) => (
              <li key={`${l.id}-${l.at ?? l.seen_at ?? ""}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                <Flag cc={l.country} />
                <span className="text-[14px] font-medium">{countryName(l.country)}</span>
                <span className="text-[13px] text-ink-soft">{pathLabel(l.path)}</span>
                <MapLink lat={l.lat} lng={l.lng} className="!min-h-9 !px-2.5 !text-[12px]" />
                {l.accuracy != null && <span className="text-[12px] text-ink-soft">±{l.accuracy} م</span>}
                <span className="ms-auto text-[12px] text-ink-soft">{fmtAgo(l.at ?? l.seen_at)}</span>
              </li>
            ))}
          </ul>
        </div>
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
