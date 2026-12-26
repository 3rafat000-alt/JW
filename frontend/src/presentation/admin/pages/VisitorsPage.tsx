"use client";

import { useMemo, useState } from "react";
import { CheckIcon, ClipboardDocumentIcon, GlobeAltIcon, MapPinIcon, SignalIcon } from "@heroicons/react/24/outline";
import { countryName, flagSrc, pathLabel } from "@/lib/countries";
import { useLive } from "@/lib/live-store";
import { eventSummary, eventTitle, fmtAgo, fmtDate } from "@/domain/admin/labels";
import { Card, EmptyState, PageHeader, StatCard, useToast } from "@/presentation/admin/primitives";
import { JourneyTimeline, MapLink } from "@/presentation/admin/LiveVisitors";

function Flag({ cc }: { cc: string | null }) {
  if (!cc || !/^[A-Za-z]{2}$/.test(cc)) {
    return (
      <span className="grid h-5 w-7 shrink-0 place-items-center rounded-[3px] bg-sand text-ink-soft">
        <GlobeAltIcon className="size-4" aria-hidden="true" />
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={flagSrc(cc, 40)} width={28} height={20} alt="" className="h-5 w-7 shrink-0 rounded-[3px] object-cover shadow-[0_0_0_1px_rgba(43,38,32,0.15)]" />;
}

/** صفحة الزيارات والمواقع: الزوار الأحياء + أحدث الإحداثيات التي سمحت بها الزائرات (24 ساعة). */
export default function VisitorsPage() {
  const toast = useToast();
  const live = useLive();
  const [copied, setCopied] = useState<string | null>(null);

  const locations = useMemo(() => live?.locations ?? [], [live]);
  const feed = useMemo(() => live?.feed ?? [], [live]);

  async function copy(l: { lat: number; lng: number; id: string; at?: string | null }) {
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

  return (
    <>
      <PageHeader
        title="الزيارات والمواقع"
        subtitle="الزوار على الموقع الآن، ومن شارك موقعها التقريبي (بسماح صريح من متصفحها) خلال آخر 24 ساعة — مع رابط الخريطة ونسخ الإحداثيات."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 text-[13px] text-ink-soft">
            <SignalIcon className="size-4 text-calm" aria-hidden="true" />تحديث تلقائي كل 5 ثوانٍ
          </span>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="الزوار الآن" value={live?.online ?? 0} hint="خلال آخر 70 ثانية" icon={<SignalIcon className="size-4" />} tone={live && live.online > 0 ? "calm" : "default"} />
        <StatCard label="زيارات آخر 24 ساعة" value={live?.last_24h ?? 0} hint="كل الزوار" icon={<GlobeAltIcon className="size-4" />} />
        <StatCard label="شاركن موقعهم" value={locations.length} hint="آخر 24 ساعة" icon={<MapPinIcon className="size-4" />} tone="bronze" />
        <StatCard label="الدول (24 ساعة)" value={live?.countries.length ?? 0} hint="بحسب Cloudflare" icon={<GlobeAltIcon className="size-4" />} />
      </div>

      {!live ? (
        <Card><p className="animate-pulse py-8 text-center text-ink-soft">جارٍ تحميل الزيارات…</p></Card>
      ) : (
        <div className="space-y-6">
          <Card title="الزوار الآن" subtitle="يتجدّد تلقائياً؛ إن شارك الزائر موقعه يظهر بجانبه." icon={<SignalIcon className="size-5" />}>
            {live.visitors.length === 0 ? (
              <EmptyState title="لا زوار على الموقع الآن" text="سيظهر أول زائر هنا فور دخوله." />
            ) : (
              <ul className="divide-y divide-line/70">
                {live.visitors.map((v) => (
                  <li key={v.id} className="py-3.5">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <Flag cc={v.country} />
                      <span className="min-w-[6.5rem] font-semibold">{countryName(v.country)}</span>
                      <span className="text-[14px] text-ink-soft">{pathLabel(v.path)}</span>
                      {v.is_ads ? <span className="rounded-full bg-[#efe3d3] px-2.5 py-0.5 text-[12px] font-medium text-bronze-deep">إعلان Google</span> : v.source ? <span className="rounded-full bg-sand px-2.5 py-0.5 text-[12px] font-medium text-ink-soft">{v.source}</span> : null}
                      {v.geo && <MapLink lat={v.geo.lat} lng={v.geo.lng} className="!min-h-9 !px-2.5 !text-[12px]" />}
                      <span className="ms-auto text-[13px] tabular-nums text-ink-soft">{v.seconds_on_site} ثانية</span>
                    </div>
                    <div className="ms-9 mt-1">
                      <JourneyTimeline visitor={v} limit={20} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card
            title="حركة الزوار الآن"
            subtitle="كل صفحة يفتحها الزائر وكل زر يضغطه — تُحدَّث تلقائيًا كل 5 ثوانٍ (آخر ساعتين)."
            icon={<SignalIcon className="size-5" />}
          >
            {feed.length === 0 ? (
              <EmptyState title="لا حركة مسجّلة بعد" text="ستظهر هنا أول صفحة يفتحها أول زائر." />
            ) : (
              <ol className="space-y-2">
                {feed.map((e, i) => {
                  const ev = { event: e.event, params: e.params ?? undefined, created_at: e.at ?? undefined };
                  const summary = eventSummary(ev);
                  return (
                    <li key={`${e.visitor}-${e.at ?? ""}-${i}`} className="flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-xl border border-line/70 bg-white/60 px-3 py-2 text-[13px]">
                      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-sand text-[11px] font-semibold text-bronze-deep" title="معرّف جلسة الزائر">
                        {e.visitor.slice(0, 4)}
                      </span>
                      <Flag cc={e.country} />
                      <span className="font-semibold text-ink">{eventTitle(ev)}</span>
                      {summary && <span className="text-ink-soft">{summary}</span>}
                      <span className="ms-auto shrink-0 tabular-nums text-[11.5px] text-ink-soft">{e.at ? fmtDate(e.at) : ""}</span>
                    </li>
                  );
                })}
              </ol>
            )}
          </Card>

          <Card title="أحدث الإحداثيات المشاركة" subtitle="شاركتها الزائرة طوعاً من متصفحها — لا تُجمع من IP ولا من أي مصدر آخر." icon={<MapPinIcon className="size-5" />}>
            {locations.length === 0 ? (
              <EmptyState title="لا إحداثيات بعد" text="عندما تسمح زائرة بتحديد موقعها في نافذة الترحيب أو داخل المحادثة، تظهر هنا مع رابط الخريطة." />
            ) : (
              <ul className="space-y-3">
                {locations.map((l) => {
                  const key = `${l.id}-${l.at ?? ""}`;
                  return (
                    <li key={key} className="rounded-2xl border border-line bg-white/70 p-3.5">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <Flag cc={l.country} />
                        <span className="font-medium">{countryName(l.country)}</span>
                        <span className="text-[13px] text-ink-soft">{pathLabel(l.path)}</span>
                        <span className="ms-auto text-[13px] text-ink-soft">{l.at ? fmtDate(l.at) : fmtAgo(l.seen_at)}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <MapLink lat={l.lat} lng={l.lng} />
                        <button
                          type="button"
                          onClick={() => copy(l)}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-[13px] font-medium text-ink-soft transition-colors hover:bg-sand hover:text-ink"
                        >
                          {copied === key ? <CheckIcon className="size-4 text-calm" /> : <ClipboardDocumentIcon className="size-4" />}
                          {copied === key ? "نُسخت" : "نسخ الإحداثيات"}
                        </button>
                        {l.accuracy != null && <span className="text-[12px] text-ink-soft">دقة ±{l.accuracy} م</span>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card tone="sand" title="كيف تصل الإحداثيات؟" icon={<GlobeAltIcon className="size-5" />}>
            <ol className="list-decimal space-y-1.5 ps-5 text-[14px] leading-7 text-ink-soft">
              <li>عند أول زيارة تظهر للزائرة نافذة هادئة تشرح الغرض وتطلب السماح.</li>
              <li>إن سمحت: يقرأ المتصفح الموقع التقريبي (الإحداثيات تظهر هنا في «الزيارات والمواقع» وفي المحادثة ضمن سجل الأحداث).</li>
              <li>لا تُكتب الإحداثيات داخل رسالة واتساب؛ بل تصل للإدارة مع رسالة «وصول زبونة جديدة» على واتساب الرقم المضبوط، مع مسار حركتها على الموقع.</li>
              <li>إن رفضت: لا يُطلب شيء مرة أخرى في نفس الجلسة، وتستمر في الموقع بشكل طبيعي.</li>
            </ol>
          </Card>
        </div>
      )}
    </>
  );
}
