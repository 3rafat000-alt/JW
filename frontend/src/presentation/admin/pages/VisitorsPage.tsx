"use client";

import { useMemo, useState } from "react";
import {
  CheckIcon, ChevronDownIcon, ClipboardDocumentIcon, GlobeAltIcon, MapPinIcon, SignalIcon,
} from "@heroicons/react/24/outline";
import { countryName, flagSrc, pathLabel } from "@/lib/countries";
import { useLive, type LiveFeedItem, type LiveVisitor } from "@/lib/live-store";
import { eventSummary, eventTitle, fmtAgo, fmtDate } from "@/domain/admin/labels";
import {
  Badge, Card, EmptyState, PageHeader, SearchField, Segmented, StatCard, cx, useToast,
} from "@/presentation/admin/primitives";
import { JourneyTimeline, earthUrl } from "@/presentation/admin/LiveVisitors";

function Flag({ cc }: { cc: string | null }) {
  if (!cc || !/^[A-Za-z]{2}$/.test(cc)) {
    return (
      <span className="grid h-5 w-7 shrink-0 place-items-center bg-sand text-ink-soft">
        <GlobeAltIcon className="size-4" aria-hidden="true" />
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={flagSrc(cc, 40)} width={28} height={20} alt="" className="h-5 w-7 shrink-0 object-cover ring-1 ring-line" />;
}

function CopyButton({ lat, lng, label = "نسخ الإحداثيات" }: { lat: number; lng: number; label?: string }) {
  const toast = useToast();
  const [done, setDone] = useState(false);
  async function run() {
    const text = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      toast("ok", `نُسخت الإحداثيات: ${text}`);
      setTimeout(() => setDone(false), 2500);
    } catch {
      toast("err", "تعذّر النسخ — انسخيها يدويًا.");
    }
  }
  return (
    <button
      type="button"
      onClick={run}
      className="inline-flex min-h-11 items-center gap-1.5 border border-line bg-transparent px-3 text-[13px] font-medium text-ink-soft transition-colors hover:border-ink hover:text-ink"
    >
      {done ? <CheckIcon className="size-4 text-calm" /> : <ClipboardDocumentIcon className="size-4" />}
      {done ? "نُسخت" : label}
    </button>
  );
}

function MapAnchor({ lat, lng }: { lat: number; lng: number }) {
  return (
    <a
      href={earthUrl(lat, lng)}
      target="_blank"
      rel="noreferrer"
      dir="ltr"
      className="inline-flex min-h-11 items-center gap-1.5 border border-line bg-transparent px-3 text-[13px] font-medium text-[#FB7185] transition-colors hover:border-ink hover:text-ink"
    >
      <MapPinIcon className="size-4 shrink-0" aria-hidden="true" />
      {lat.toFixed(5)}, {lng.toFixed(5)}
    </a>
  );
}

/** زر كشف/إخفاء تفاصيل أي عنصر */
function Toggle({
  open, onToggle, labelOpen, labelClosed, controls,
}: { open: boolean; onToggle: () => void; labelOpen: string; labelClosed: string; controls?: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={controls}
      className="inline-flex min-h-11 items-center gap-1.5 border border-line bg-transparent px-3 text-[13px] font-semibold text-ink transition-colors hover:border-[var(--adm-accent)] hover:text-[var(--adm-accent-soft)]"
    >
      {open ? labelOpen : labelClosed}
      <ChevronDownIcon className={cx("size-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
    </button>
  );
}

const FEED_FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "كل الأحداث" },
  { value: "page_view", label: "فتح صفحات" },
  { value: "scroll_depth", label: "التمرير" },
  { value: "geolocation", label: "الموقع الجغرافي" },
  { value: "cta_click", label: "نقر أزرار" },
  { value: "chat_open", label: "فتح المحادثة" },
  { value: "whatsapp", label: "واتساب" },
];

const matchFeedFilter = (e: LiveFeedItem, f: string) => f === "all" || (f === "whatsapp" ? e.event.startsWith("whatsapp") : e.event === f);

/** ملخص حركة زائر واحد: الصفحات التي فتحها، أقصى تمرير، آخر نشاط، والمصدر من الإسناد.</summary> */
function visitorStats(v: LiveVisitor) {
  const journey = v.journey ?? [];
  const pageCounts: Record<string, number> = {};
  let maxScroll = 0;
  let utmSource: string | null = null;
  let utmCampaign: string | null = null;
  for (const e of journey) {
    const p = (e.params ?? {}) as Record<string, unknown>;
    if (e.event === "page_view" && typeof p.page_path === "string") {
      pageCounts[p.page_path] = (pageCounts[p.page_path] ?? 0) + 1;
    }
    if (e.event === "scroll_depth" && p.percent != null) {
      maxScroll = Math.max(maxScroll, Number(p.percent) || 0);
    }
    if (!utmSource && typeof p.utm_source === "string") utmSource = p.utm_source;
    if (!utmCampaign && typeof p.utm_campaign === "string") utmCampaign = p.utm_campaign;
  }
  return {
    pages: Object.entries(pageCounts).sort((a, b) => b[1] - a[1]),
    maxScroll,
    latestAt: journey[0]?.at ?? null,
    utmSource,
    utmCampaign,
    events: journey.length,
  };
}

/** صفحة الزيارات والمواقع: متابعة حيّة لكل زائر وكل حركة، بفلاتر وفتح/إغلاق وتفاصيل كاملة. */
export default function VisitorsPage() {
  const live = useLive();
  const [vFilter, setVFilter] = useState<"all" | "ads" | "located" | "unlocated">("all");
  const [vQuery, setVQuery] = useState("");
  const [openVisitors, setOpenVisitors] = useState<Record<string, boolean>>({});
  const [feedFilter, setFeedFilter] = useState("all");
  const [feedQuery, setFeedQuery] = useState("");
  const [showAllFeed, setShowAllFeed] = useState(false);
  const [openLocations, setOpenLocations] = useState<Record<string, boolean>>({});

  const visitors = useMemo(() => live?.visitors ?? [], [live]);
  const feed = useMemo(() => live?.feed ?? [], [live]);
  const locations = useMemo(() => live?.locations ?? [], [live]);

  const filteredVisitors = useMemo(() => {
    const q = vQuery.trim().toLowerCase();
    return visitors.filter((v) => {
      if (vFilter === "ads" && !v.is_ads) return false;
      if (vFilter === "located" && !v.geo) return false;
      if (vFilter === "unlocated" && v.geo) return false;
      if (!q) return true;
      const hay = `${v.id} ${v.country ?? ""} ${countryName(v.country)} ${v.path} ${v.source ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [visitors, vFilter, vQuery]);

  const filteredFeed = useMemo(() => {
    const q = feedQuery.trim().toLowerCase();
    return feed.filter((e) => {
      if (!matchFeedFilter(e, feedFilter)) return false;
      if (!q) return true;
      const ev = { event: e.event, params: e.params ?? undefined };
      const hay = `${e.visitor} ${e.country ?? ""} ${countryName(e.country)} ${eventTitle(ev)} ${eventSummary(ev) ?? ""} ${e.event}`.toLowerCase();
      return hay.includes(q);
    });
  }, [feed, feedFilter, feedQuery]);

  const feedCounts = useMemo(() => {
    const m: Record<string, number> = { all: feed.length };
    for (const f of FEED_FILTERS) {
      if (f.value !== "all") m[f.value] = feed.filter((e) => matchFeedFilter(e, f.value)).length;
    }
    return m;
  }, [feed]);

  const openAll = () => {
    const next: Record<string, boolean> = {};
    for (const v of filteredVisitors) next[v.id] = true;
    setOpenVisitors(next);
  };
  const closeAll = () => setOpenVisitors({});

  const eventFeed = showAllFeed ? filteredFeed : filteredFeed.slice(0, 12);

  return (
    <>
      <PageHeader
        eyebrow="مساحة نهلى · متابعة حيّة"
        title="الزيارات والمواقع"
        subtitle="كل زائر دخل الموقع — وش يفتح، وين يوصل، وش يضغط، وهل شارك موقعه — بأسلوب مباشر يتجدّد كل 5 ثوانٍ. جرّبي الفلاتر وافتحي تفاصيل أي زائر."
        actions={
          <span className="inline-flex items-center gap-2 border border-line px-3.5 py-2 text-[13px] text-ink-soft">
            <span className="relative flex size-2.5" aria-hidden="true">
              {!!live && live.online > 0 && <span className="absolute inline-flex size-full animate-ping rounded-full bg-calm/50 motion-reduce:animate-none" />}
              <span className={cx("relative inline-flex size-2.5 rounded-full", live && live.online > 0 ? "bg-calm" : "bg-ink-soft/40")} />
            </span>
            تحديث تلقائي كل 5 ثوانٍ
          </span>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="الزوار الآن" value={live?.online ?? 0} hint="خلال آخر 70 ثانية" icon={<SignalIcon className="size-4" />} index={0} tone={live && live.online > 0 ? "calm" : "default"} />
        <StatCard label="زيارات آخر 24 ساعة" value={live?.last_24h ?? 0} hint="كل الزوار" icon={<GlobeAltIcon className="size-4" />} index={1} />
        <StatCard label="شاركن موقعهم" value={locations.length} hint="آخر 24 ساعة" icon={<MapPinIcon className="size-4" />} index={2} tone="bronze" />
        <StatCard label="أحداث مسجّلة الآن" value={feed.length} hint="آخر ساعتين — كل حركة" icon={<SignalIcon className="size-4" />} index={3} />
      </div>

      {!live ? (
        <Card title="جارٍ تحميل الزيارات…">
          <p className="animate-pulse py-6 text-center text-ink-soft">نجمع حركة الزوار من الخادم…</p>
        </Card>
      ) : (
        <div className="space-y-8">
          {/* ——— 1) الزوار الآن + فلاترهم ——— */}
          <Card
            tone="sand"
            title="الزوار الآن"
            subtitle="كل زائر ببطاقة مستقلة؛ افتحي تفاصيله لتري كل حركاته، أو فلتر حسب نوعه."
            icon={<SignalIcon className="size-5" />}
            actions={<Badge tone="neutral">{filteredVisitors.length} من {visitors.length}</Badge>}
          >
            <div className="mb-4 flex flex-wrap items-center gap-3 border-b border-line pb-4">
              <Segmented
                ariaLabel="فلترة الزوار حسب النوع"
                value={vFilter}
                onChange={setVFilter}
                options={[
                  { value: "all", label: "كل الزوار", count: visitors.length },
                  { value: "ads", label: "من إعلان Google", count: visitors.filter((v) => v.is_ads).length },
                  { value: "located", label: "شارك موقعه", count: visitors.filter((v) => !!v.geo).length },
                  { value: "unlocated", label: "لم يشارك موقعه", count: visitors.filter((v) => !v.geo).length },
                ]}
              />
              <SearchField value={vQuery} onChange={setVQuery} placeholder="ابحث بدولة/صفحة/معرّف زائر" ariaLabel="بحث في الزوار" className="w-full sm:ms-auto sm:w-64" />
              {visitors.length > 0 && (
                <div className="flex gap-2">
                  <button type="button" onClick={openAll} className="min-h-11 border border-line px-3 text-[13px] font-medium hover:border-ink">فتح الكل</button>
                  <button type="button" onClick={closeAll} className="min-h-11 border border-line px-3 text-[13px] font-medium hover:border-ink">إغلاق الكل</button>
                </div>
              )}
            </div>

            {filteredVisitors.length === 0 ? (
              <EmptyState
                title={visitors.length === 0 ? "لا زوار على الموقع الآن" : "لا زوار يطابقون الفلتر"}
                text={visitors.length === 0 ? "سيظهر أول زائر هنا فور دخوله مع كل حركة يقوم بها." : "جرّبي تغيير نوع الفلتر أو مسح البحث."}
              />
            ) : (
              <ul className="divide-y divide-line/70">
                {filteredVisitors.map((v) => {
                  const open = !!openVisitors[v.id];
                  const stats = visitorStats(v);
                  return (
                    <li key={v.id} className="py-3.5">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                        <Flag cc={v.country} />
                        <span className="min-w-[6.5rem] font-bold">{countryName(v.country)}</span>
                        <span className="text-[13.5px] text-ink-soft">{pathLabel(v.path)}</span>
                        {v.is_ads && <Badge tone="bronze">إعلان Google</Badge>}
                        {!v.is_ads && v.source && <Badge tone="neutral">{v.source}</Badge>}
                        {v.geo && <Badge tone="success">شارك موقعه</Badge>}
                        {stats.pages.length > 0 && <Badge tone="neutral">{stats.pages.length} صفحة</Badge>}
                        {stats.maxScroll > 0 && <Badge tone="neutral">تمرير {stats.maxScroll}%</Badge>}
                        <Badge tone="neutral">{stats.events} حركة</Badge>
                        <span className="ms-auto text-[13px] tabular-nums text-ink-soft">منذ {v.seconds_on_site} ثانية</span>
                        <Toggle
                          open={open}
                          onToggle={() => setOpenVisitors((m) => ({ ...m, [v.id]: !m[v.id] }))}
                          labelOpen="إغلاق التفاصيل"
                          labelClosed="عرض التفاصيل"
                          controls={`visitor-${v.id}`}
                        />
                      </div>

                      {open && (
                        <div id={`visitor-${v.id}`} className="mt-3 border-s-2 border-[var(--adm-accent)] ps-4">
                          <dl className="mb-3 grid gap-x-8 gap-y-1 text-[13px] sm:grid-cols-2 lg:grid-cols-3">
                            <div className="flex justify-between gap-2 border-b border-line/60 py-1"><dt className="text-ink-soft">معرّف الزائر</dt><dd dir="ltr" className="font-semibold">{v.id}</dd></div>
                            <div className="flex justify-between gap-2 border-b border-line/60 py-1"><dt className="text-ink-soft">آخر صفحة</dt><dd className="font-semibold">{pathLabel(v.path)}</dd></div>
                            <div className="flex justify-between gap-2 border-b border-line/60 py-1"><dt className="text-ink-soft">المصدر</dt><dd className="font-semibold">{stats.utmSource || v.source || (v.is_ads ? "إعلان Google" : "—")}</dd></div>
                            <div className="flex justify-between gap-2 border-b border-line/60 py-1"><dt className="text-ink-soft">الحملة</dt><dd className="font-semibold">{stats.utmCampaign || (v.is_ads ? "إعلان Google" : "—")}</dd></div>
                            <div className="flex justify-between gap-2 border-b border-line/60 py-1"><dt className="text-ink-soft">مدة الزيارة</dt><dd className="font-semibold tabular-nums">{v.seconds_on_site} ثانية</dd></div>
                            <div className="flex justify-between gap-2 border-b border-line/60 py-1"><dt className="text-ink-soft">خمول</dt><dd className="font-semibold tabular-nums">{v.idle_seconds} ثانية</dd></div>
                            <div className="flex justify-between gap-2 border-b border-line/60 py-1"><dt className="text-ink-soft">عدد الحركات المسجّلة</dt><dd className="font-semibold tabular-nums">{stats.events}</dd></div>
                            <div className="flex justify-between gap-2 border-b border-line/60 py-1"><dt className="text-ink-soft">أقصى تمرير في الصفحة</dt><dd className="font-semibold tabular-nums">{stats.maxScroll > 0 ? `${stats.maxScroll}%` : "—"}</dd></div>
                            <div className="flex justify-between gap-2 border-b border-line/60 py-1"><dt className="text-ink-soft">آخر نشاط</dt><dd className="font-semibold">{stats.latestAt ? fmtDate(stats.latestAt) : "—"}</dd></div>
                            <div className="flex justify-between gap-2 border-b border-line/60 py-1 sm:col-span-2 lg:col-span-3"><dt className="text-ink-soft">الموقع الجغرافي</dt><dd className="font-semibold">{v.geo ? `${v.geo.lat.toFixed(5)}, ${v.geo.lng.toFixed(5)}${v.geo.accuracy != null ? ` (±${v.geo.accuracy} م)` : ""}` : "لم يُشارك"}</dd></div>
                          </dl>

                          <div className="mb-3">
                            <p className="mb-1 text-[12.5px] font-semibold text-ink-soft">الصفحات التي فتحها (الأكثر تكراراً أولاً)</p>
                            {stats.pages.length === 0 ? (
                              <p className="text-[12.5px] text-ink-soft">لم تُسجَّل صفحات بعد (ستظهر خلال ثوانٍ من دخوله).</p>
                            ) : (
                              <ul className="flex flex-wrap gap-1.5">
                                {stats.pages.map(([p, count]) => (
                                  <li key={p} className="inline-flex items-center gap-1.5 border border-line px-2 py-0.5 text-[12.5px]">
                                    <span title={p}>{pathLabel(p)}</span>
                                    <b className="tabular-nums text-[#FB7185]">×{count}</b>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>

                          {v.geo && (
                            <div className="mb-3 flex flex-wrap items-center gap-2">
                              <MapAnchor lat={v.geo.lat} lng={v.geo.lng} />
                              <CopyButton lat={v.geo.lat} lng={v.geo.lng} />
                              {v.geo.at && <span className="text-[12px] text-ink-soft">وقت المشاركة: {fmtDate(v.geo.at)}</span>}
                            </div>
                          )}

                          <p className="mb-1 text-[12.5px] font-semibold text-ink-soft">كل الحركات على الموقع (الأحدث أولاً)</p>
                          <JourneyTimeline visitor={v} limit={60} />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {/* ——— 2) شريط حركة الزوار المباشر ——— */}
          <Card
            tone="calm"
            title="حركة الزوار الآن"
            subtitle="كل صفحة تُفتح، كل تمرير، كل موقع، كل زر — تُحدَّث تلقائياً كل 5 ثوانٍ (آخر ساعتين)."
            icon={<SignalIcon className="size-5" />}
            actions={<Badge tone="neutral">{filteredFeed.length} حدث</Badge>}
          >
            <div className="mb-4 flex flex-wrap items-center gap-3 border-b border-line pb-4">
              <Segmented
                ariaLabel="فلترة أحداث الحركة"
                value={feedFilter}
                onChange={setFeedFilter}
                options={FEED_FILTERS.map((f) => ({ value: f.value, label: f.label, count: feedCounts[f.value] ?? 0 }))}
              />
              <SearchField value={feedQuery} onChange={setFeedQuery} placeholder="ابحث في الأحداث (صفحة، زر، دولة…)" ariaLabel="بحث في حركة الزوار" className="w-full sm:ms-auto sm:w-64" />
            </div>

            {filteredFeed.length === 0 ? (
              <EmptyState title={feed.length === 0 ? "لا حركة مسجّلة بعد" : "لا أحداث تطابق الفلتر"} text="ستظهر هنا أول صفحة يفتحها أول زائر، ثم كل حركة تالية." />
            ) : (
              <>
                <ol className="space-y-2">
                  {eventFeed.map((e, i) => {
                    const ev = { event: e.event, params: e.params ?? undefined, created_at: e.at ?? undefined };
                    const summary = eventSummary(ev);
                    const geo = e.params && e.params.geo_lat != null && e.params.geo_lng != null
                      ? { lat: Number(e.params.geo_lat), lng: Number(e.params.geo_lng) }
                      : null;
                    return (
                      <li key={`${e.visitor}-${e.at ?? ""}-${i}`} className="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-line/70 pb-2 text-[13px] last:border-0">
                        <span className="grid size-8 shrink-0 place-items-center border border-line text-[11px] font-bold text-ink-soft" title="معرّف جلسة الزائر">
                          {e.visitor.slice(0, 4)}
                        </span>
                        <Flag cc={e.country} />
                        <span className="font-semibold text-ink">{eventTitle(ev)}</span>
                        {summary && <span className="text-ink-soft">— {summary}</span>}
                        {geo && <MapAnchor lat={geo.lat} lng={geo.lng} />}
                        <span className="ms-auto shrink-0 tabular-nums text-[12px] text-ink-soft">{e.at ? fmtDate(e.at) : ""}</span>
                      </li>
                    );
                  })}
                </ol>
                {filteredFeed.length > 12 && (
                  <button
                    type="button"
                    onClick={() => setShowAllFeed((v) => !v)}
                    className="mt-3 min-h-11 w-full border border-line text-[13px] font-semibold text-ink-soft transition-colors hover:border-ink hover:text-ink"
                  >
                    {showAllFeed ? "إخفاء الأحداث الأقدم" : `عرض كل الأحداث (${filteredFeed.length})`}
                  </button>
                )}
              </>
            )}
          </Card>

          {/* ——— 3) أحدث الإحداثيات المشاركة ——— */}
          <Card
            title="أحدث الإحداثيات المشاركة"
            subtitle="شاركتها الزائرة طوعاً من متصفحها — لا تُجمع من IP ولا من أي مصدر آخر، وتوصل للشيخة مع وصول الزبونة إلى واتساب."
            icon={<MapPinIcon className="size-5" />}
            actions={<Badge tone="neutral">{locations.length} موقع</Badge>}
          >
            {locations.length === 0 ? (
              <EmptyState title="لا إحداثيات بعد" text="عندما تسمح زائرة بتحديد موقعها، تظهر هنا مع رابط Google Earth وزر النسخ." />
            ) : (
              <ul className="divide-y divide-line/70">
                {locations.map((l) => {
                  const key = `${l.id}-${l.at ?? ""}`;
                  const open = !!openLocations[key];
                  return (
                    <li key={key} className="py-3.5">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                        <Flag cc={l.country} />
                        <span className="font-bold">{countryName(l.country)}</span>
                        <span className="text-[13.5px] text-ink-soft">{pathLabel(l.path)}</span>
                        <span className="ms-auto text-[13px] text-ink-soft">{l.at ? fmtDate(l.at) : fmtAgo(l.seen_at)}</span>
                        <Toggle
                          open={open}
                          onToggle={() => setOpenLocations((m) => ({ ...m, [key]: !m[key] }))}
                          labelOpen="إغلاق"
                          labelClosed="عرض الموقع"
                        />
                      </div>
                      {open && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 border-s-2 border-[var(--adm-accent)] ps-4">
                          <MapAnchor lat={l.lat} lng={l.lng} />
                          <CopyButton lat={l.lat} lng={l.lng} />
                          {l.accuracy != null && <span className="text-[12px] text-ink-soft">دقة ±{l.accuracy} م</span>}
                          <span className="text-[12px] text-ink-soft" dir="ltr">{l.lat.toFixed(6)}, {l.lng.toFixed(6)}</span>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card title="كيف تصل المعلومة إلى الشيخة؟" icon={<GlobeAltIcon className="size-5" />} tone="ink">
            <ol className="list-decimal space-y-2 ps-5 text-[14px] leading-7 text-ink-soft">
              <li>عند أول زيارة تظهر للزائرة نافذة هادئة لطلب السماح بقراءة موقعها التقريبي.</li>
              <li>إن سمحت: تُحفظ الإحداثيات في متصفحها وتظهر في هذه الصفحة وفي المحادثة ضمن سجل الأحداث.</li>
              <li>لا تُكتب الإحداثيات داخل رسالة واتساب؛ بل عند وصول رسالة الزبونة إلى واتساب الجسر، يرسل النظام رسالة أنيقة إلى رقم تنبيهات المالكة (+963 967 211 672) فيها الاسم والرقم والرسالة والإحداثيات مع رابط Google Earth ومسار حركتها.</li>
              <li>إن رفضت: لا يُطلب منها شيء مرة أخرى في نفس الجلسة، وتستمر في الموقع بشكل طبيعي.</li>
            </ol>
          </Card>
        </div>
      )}
    </>
  );
}
