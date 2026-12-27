"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowDownIcon, ArrowPathIcon, ArrowTrendingUpIcon, ArrowUpIcon, ChatBubbleLeftRightIcon,
  DevicePhoneMobileIcon, MapPinIcon, MegaphoneIcon, QrCodeIcon, SignalIcon, SparklesIcon,
  UserGroupIcon, XMarkIcon,
} from "@heroicons/react/24/outline";
import type { Stats } from "@/domain/admin/types";
import { eventSummary, eventTitle, num } from "@/domain/admin/labels";
import { fmtRange, spanDays } from "@/domain/admin/dateRange";
import { get } from "@/infrastructure/admin/AdminHttpClient";
import { useResource } from "@/application/admin/useResource";
import { useDateRange } from "@/presentation/admin/date-range";
import {
  Badge, Card, EmptyState, ErrorState, PageHeader, SearchField, Spinner, StatCard, StaleNotice, cx, inputCls,
} from "@/presentation/admin/primitives";
import { TrendChart } from "@/presentation/admin/trend-chart";
import HealthCard from "@/presentation/admin/HealthCard";
import DatePresetBar from "@/presentation/admin/DatePresetBar";
import { useLive } from "@/lib/live-store";
import { countryName, pathLabel } from "@/lib/countries";
import Funnel from "@/presentation/admin/overview/Funnel";
import ActivityFeed from "@/presentation/admin/overview/ActivityFeed";
import LiveRadar from "@/presentation/admin/overview/LiveRadar";
import LocationsPanel from "@/presentation/admin/overview/LocationsPanel";
import VisitorDrawer from "@/presentation/admin/overview/VisitorDrawer";
import {
  feedEvent, feedMatchesPage, feedMatchesStage, inRange, journeyInRange, matchesText, rangeBounds, visitorMatchesPage,
  visitorMatchesStage, type GeoFilter, type StageFilter,
} from "@/presentation/admin/overview/helpers";
import type { LiveVisitor } from "@/lib/live-store";

function Skeleton({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={cx("block animate-pulse bg-[#1c1c1a]", className)} />;
}

/** نسبة التغيّر عن الفترة السابقة (سهم + إشارة + كلمة، لا لون وحده). */
function Delta({ cur, prev, suffix = "" }: { cur: number; prev: number | undefined; suffix?: string }) {
  if (prev === undefined) return null;
  if (prev === 0) return <p className="mt-1 text-[12px] text-ink-soft">{cur > 0 ? "جديد هذه الفترة" : "بلا تغيّر"}</p>;
  const pct = Math.round(((cur - prev) / prev) * 100);
  if (pct === 0) return <p className="mt-1 text-[12px] text-ink-soft">بلا تغيّر · كانت {num(prev)}{suffix}</p>;
  const up = pct > 0;
  const Icon = up ? ArrowUpIcon : ArrowDownIcon;
  return (
    <p className={cx("mt-1 flex items-center gap-1 text-[12px] font-medium", up ? "text-[#e36a7e]" : "text-ink-soft")}>
      <Icon className="size-3.5" aria-hidden="true" />
      <span dir="ltr">{up ? "+" : ""}{pct}%</span>
      <span className="font-normal text-ink-soft">كانت {num(prev)}{suffix}</span>
    </p>
  );
}

const QUICK_LINKS = [
  { href: "/admin/visitors", label: "الزيارات والمواقع", desc: "الزوار الآن وإحداثياتهم", Icon: MapPinIcon },
  { href: "/admin/conversations", label: "المحادثات", desc: "اقرئي وتولّاي المحادثات", Icon: ChatBubbleLeftRightIcon },
  { href: "/admin/agent", label: "ذكاء الوكيلة", desc: "تحليل الاستقبال والتعلّم", Icon: SparklesIcon },
  { href: "/admin/whatsapp", label: "ربط واتساب", desc: "الحالة، QR، والتشخيص", Icon: QrCodeIcon },
  { href: "/admin/conversions", label: "التحويلات وGoogle", desc: "سجل الإحالات والورقة", Icon: ArrowTrendingUpIcon },
  { href: "/admin/ads", label: "وكيل الإعلانات", desc: "تقرير الحملة والاقتراحات", Icon: MegaphoneIcon },
];

export default function OverviewPage() {
  const { range, qs, prevQs } = useDateRange();
  const { data: stats, error, staleError, loading, reload } = useResource(() => get<Stats>(`/admin/stats?${qs}`), [qs], 30000);
  const prev = useResource(() => (prevQs ? get<Stats>(`/admin/stats?${prevQs}`) : Promise.resolve(null)), [prevQs], 30000);
  const config = useResource(() => get<{ whatsapp_number: string | null }>("/public/config"), [], 120000);
  const live = useLive();

  // حالة الفلاتر التفاعلية
  const [stage, setStage] = useState<StageFilter>("all");
  const [geoFilter, setGeoFilter] = useState<GeoFilter>("all");
  const [pageFilter, setPageFilter] = useState("");
  const [query, setQuery] = useState("");
  const [drawerId, setDrawerId] = useState<string | null>(null);

  const bounds = useMemo(() => rangeBounds(range), [range]);
  const waNumber = config.data?.whatsapp_number ?? null;

  const pathOptions = useMemo(() => {
    const set = new Set<string>();
    for (const v of live?.visitors ?? []) {
      if (v.path) set.add(v.path);
      for (const e of v.journey ?? []) {
        const p = (e.params as Record<string, unknown> | undefined)?.page_path;
        if (typeof p === "string" && p) set.add(p);
      }
    }
    for (const l of live?.locations ?? []) if (l.path) set.add(l.path);
    for (const e of live?.feed ?? []) {
      const p = (e.params as Record<string, unknown> | undefined)?.page_path;
      if (typeof p === "string" && p) set.add(p);
    }
    return [...set].sort();
  }, [live]);

  // ——— KPI ———
  const t = stats?.totals;
  const last24h = live?.last_24h ?? 0;
  const prev24h = live?.prev_24h;
  const geoShared = live?.geo_shared ?? 0;
  const geoRate = last24h > 0 ? Math.round((geoShared / last24h) * 100) : 0;
  const sessions = t?.sessions ?? 0;
  const chatRate = sessions > 0 && t ? Math.round((t.conversations / sessions) * 100) : 0;
  const clickRate = sessions > 0 && t ? Math.round((t.whatsapp_clicks / sessions) * 100) : 0;
  const waRate = sessions > 0 && t ? Math.round((t.handoffs / sessions) * 100) : 0;
  const prevTotals = prevQs ? prev.data?.totals : undefined;
  const prevWaRate = prevTotals && prevTotals.sessions > 0 ? Math.round((prevTotals.handoffs / prevTotals.sessions) * 100) : undefined;

  // ——— فلترة الزوار اللحظيين ———
  const visibleVisitors = useMemo(() => {
    const list = live?.visitors ?? [];
    return list.filter((v) => {
      const journey = journeyInRange(v, bounds);
      if (geoFilter === "located" && !v.geo) return false;
      if (geoFilter === "unlocated" && v.geo) return false;
      if (!visitorMatchesPage(v, journey, pageFilter)) return false;
      if (!visitorMatchesStage(journey, stage)) return false;
      const hay: (string | null | undefined)[] = [v.id, v.country, countryName(v.country), v.path, v.source];
      for (const e of journey) {
        const ev = { event: e.event, params: e.params ?? undefined };
        hay.push(e.event, eventTitle(ev), eventSummary(ev), (ev.params as Record<string, unknown> | undefined)?.page_path as string | undefined);
      }
      return matchesText(hay, query);
    });
  }, [live, bounds, geoFilter, pageFilter, stage, query]);

  // ——— فلترة سجل المواقع (24 ساعة) ———
  const visibleLocations = useMemo(() => {
    if (geoFilter === "unlocated") return [];
    return (live?.locations ?? []).filter((l) => {
      if (!inRange(l.at ?? l.seen_at, bounds)) return false;
      if (pageFilter && l.path !== pageFilter) return false;
      return matchesText([l.id, l.country, countryName(l.country), l.path, String(l.lat), String(l.lng)], query);
    });
  }, [live, bounds, geoFilter, pageFilter, query]);

  // ——— فلترة جدول النشاط ———
  const visibleFeed = useMemo(() => {
    const geoById = new Map((live?.visitors ?? []).map((v) => [v.id, !!v.geo]));
    return (live?.feed ?? []).filter((e) => {
      if (!inRange(e.at, bounds)) return false;
      if (!feedMatchesStage(e, stage)) return false;
      if (!feedMatchesPage(e, pageFilter)) return false;
      if (geoFilter === "located" && !(geoById.get(e.visitor) || (e.params && e.params.geo_lat != null))) return false;
      if (geoFilter === "unlocated" && geoById.get(e.visitor) === true) return false;
      const ev = feedEvent(e);
      const hay = [e.visitor, e.country, countryName(e.country), e.event, eventTitle(ev), eventSummary(ev), (ev.params as Record<string, unknown> | undefined)?.page_path as string | undefined];
      return matchesText(hay, query);
    });
  }, [live, bounds, stage, geoFilter, pageFilter, query]);

  const hasFilters = stage !== "all" || geoFilter !== "all" || pageFilter !== "" || query.trim() !== "";
  const resetFilters = () => {
    setStage("all");
    setGeoFilter("all");
    setPageFilter("");
    setQuery("");
  };

  const drawerVisitor: LiveVisitor | undefined = drawerId ? (live?.visitors ?? []).find((v) => v.id === drawerId) : undefined;

  const stageLabel = stage === "visits" ? "الزيارات" : stage === "chats" ? "المحادثات" : stage === "whatsapp" ? "واتساب" : "";
  const loaded = !loading || !!stats;

  return (
    <>
      <PageHeader
        eyebrow="المتابعة اليومية · نظرة عامة"
        title="لوحة المتابعة"
        subtitle={`كيف تتحوّل الزيارات إلى محادثات ثم إلى واتساب — بفترة ${fmtRange(range)} (${spanDays(range.from, range.to)} يوماً). كل الأرقام حيّة من الموقع.`}
        actions={
          <span className="inline-flex items-center gap-2 text-[12px] font-medium text-ink-soft" role="status" aria-live="polite">
            {loading && stats ? (<><Spinner className="size-3.5" />جارٍ التحديث…</>) : (<><span className="size-2 rounded-full bg-[#c84458]" aria-hidden="true" />تحديث تلقائي كل 5 ثوانٍ</>)}
          </span>
        }
      />

      <StaleNotice message={staleError} />

      {/* ——— 1) KPI Strip — 4 بطاقات متساوية ——— */}
      {error && !stats ? (
        <div className="mb-8 border border-line"><ErrorState message={error} onRetry={reload} /></div>
      ) : !loaded ? (
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true" aria-label="جارٍ تحميل المؤشرات">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="border-t border-[var(--adm-line-strong)] pt-3">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="mt-3 h-8 w-20" />
              <Skeleton className="mt-2 h-3 w-40" />
            </div>
          ))}
        </div>
      ) : (
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="الزوار الآن"
            index={0}
            tone={live && live.online > 0 ? "calm" : "default"}
            icon={<SignalIcon className="size-4" />}
            value={
              <span className="inline-flex items-center gap-2.5">
                {num(live?.online ?? 0)}
                <span className="relative flex size-2.5" aria-hidden="true">
                  {live && live.online > 0 && <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#c84458]/60 motion-reduce:animate-none" />}
                  <span className={cx("relative inline-flex size-2.5 rounded-full", live && live.online > 0 ? "bg-[#c84458]" : "bg-ink-soft/40")} />
                </span>
              </span>
            }
            hint="زائر متصل خلال آخر 70 ثانية (نبضة كل 25 ثانية)"
          />
          <StatCard
            label="زيارات 24 ساعة"
            index={1}
            icon={<UserGroupIcon className="size-4" />}
            value={num(last24h)}
            hint="مقارنة بالـ24 ساعة السابقة"
            delta={<Delta cur={last24h} prev={prev24h} />}
          />
          <StatCard
            label="معدل التحويل إلى واتساب"
            index={2}
            tone="bronze"
            icon={<DevicePhoneMobileIcon className="size-4" />}
            value={`${waRate}%`}
            hint={`محادثات ${chatRate}% · نقر واتساب ${clickRate}% من الزيارات`}
            delta={<Delta cur={waRate} prev={prevWaRate} suffix="%" />}
          />
          <StatCard
            label="نسبة مشاركة الموقع"
            index={3}
            icon={<MapPinIcon className="size-4" />}
            value={`${geoRate}%`}
            hint={`${num(geoShared)} من ${num(last24h)} زائر خلال 24 ساعة`}
          />
        </div>
      )}

      {/* ——— 3) شريط الفلترة الموحّد (يشمل النطاق الزمني) ——— */}
      <section aria-label="فلترة المتابعة والنشاط" className="mb-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold text-ink">فلترة المتابعة</h2>
          {hasFilters && <Badge tone="bronze">فلاتر مفعّلة</Badge>}
        </div>
        <DatePresetBar />
        <div className="flex flex-wrap items-end gap-3 border border-line bg-[#111110] p-4">
          <div className="min-w-[9.5rem]">
            <label htmlFor="ov-geo" className="mb-1 block text-[12px] font-semibold text-ink-soft">حالة الموقع</label>
            <select id="ov-geo" value={geoFilter} onChange={(e) => setGeoFilter(e.target.value as GeoFilter)} className={inputCls}>
              <option value="all">كل الزوار</option>
              <option value="located">بإحداثيات (سمح بالموقع)</option>
              <option value="unlocated">بدون إحداثيات</option>
            </select>
          </div>
          <div className="min-w-[11rem]">
            <label htmlFor="ov-page" className="mb-1 block text-[12px] font-semibold text-ink-soft">الصفحة / المسار</label>
            <select id="ov-page" value={pageFilter} onChange={(e) => setPageFilter(e.target.value)} className={inputCls}>
              <option value="">كل الصفحات</option>
              {pathOptions.map((p) => (
                <option key={p} value={p}>{pathLabel(p)}</option>
              ))}
            </select>
          </div>
          <div className="min-w-[12rem] flex-1">
            <label htmlFor="ov-search" className="mb-1 block text-[12px] font-semibold text-ink-soft">بحث نصي</label>
            <div id="ov-search"><SearchField value={query} onChange={setQuery} placeholder="دولة، صفحة، حدث، معرّف زائر…" ariaLabel="بحث في المتابعة" /></div>
          </div>
          {stage !== "all" && (
            <div>
              <span className="mb-1 block text-[12px] font-semibold text-ink-soft">مرحلة القمع</span>
              <span className="inline-flex min-h-[2.75rem] items-center gap-2 border border-[var(--adm-accent)] bg-[var(--adm-accent-wash)] px-3 text-[12.5px] font-semibold text-ink">
                {stageLabel}
                <button type="button" onClick={() => setStage("all")} aria-label="إلغاء فلترة المرحلة" className="grid size-6 place-items-center hover:bg-white/10"><XMarkIcon className="size-4" /></button>
              </span>
            </div>
          )}
          <button type="button" onClick={resetFilters} disabled={!hasFilters} className="adm-btn adm-btn--secondary adm-btn--sm">
            <ArrowPathIcon className="size-4" aria-hidden="true" />إعادة ضبط
          </button>
        </div>
      </section>

      {/* ——— 2) قمع التحويل التفاعلي ——— */}
      <Card
        className="mb-8"
        tone="sand"
        title="قمع التحويل"
        subtitle="الزيارات ← المحادثات ← واتساب للفترة المختارة. اضغطي على أي مرحلة لفلترة جدول النشاط والزوار والمواقع أسفل الصفحة."
        icon={<ArrowTrendingUpIcon className="size-5" />}
      >
        {t ? <Funnel totals={t} stage={stage} onStage={setStage} /> : <div className="space-y-2"><Skeleton className="h-24 w-full" /><Skeleton className="h-4 w-64" /></div>}
      </Card>

      {/* ——— جدول النشاط المفلتر ——— */}
      <Card
        className="mb-8"
        tone="calm"
        title="أحدث حركة الزوار"
        subtitle="كل حدث حسب الفلترة الحالية — أحدث 10 أحداث (بقية الحركة في صفحة الزيارات والمواقع)."
        icon={<SignalIcon className="size-5" />}
        actions={<Badge tone="neutral">{visibleFeed.length} حدث</Badge>}
      >
        <ActivityFeed items={visibleFeed.slice(0, 10)} hasAny={(live?.feed?.length ?? 0) > 0} onReset={resetFilters} />
      </Card>

      {/* ——— 4) Split View: المواقع (مساند يمين) + رادار الزوار (رئيسي يسار) ——— */}
      <div className="mb-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)]">
        <div className="order-2 min-w-0 lg:order-1">
          <Card
            title="من شاركوا موقعهم (24 ساعة)"
            subtitle="الإحداثيات التي سمحت بها الزائرات فقط — بلا IP."
            icon={<MapPinIcon className="size-5" />}
            actions={<Badge tone="neutral">{visibleLocations.length} زائر</Badge>}
          >
            <LocationsPanel locations={visibleLocations} waNumber={waNumber} geoFilter={geoFilter} />
          </Card>
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <Card
            title="رادار الزوار اللحظي"
            subtitle="من هو على الموقع الآن — اضغطي على أي زائر لفتح درج تفاصيله دون مغادرة الصفحة."
            icon={<SignalIcon className="size-5" />}
            actions={
              <Badge tone="neutral">
                {visibleVisitors.length} من {live?.online ?? 0}
              </Badge>
            }
          >
            <LiveRadar
              visitors={visibleVisitors}
              totalOnline={live?.online ?? 0}
              bounds={bounds}
              onOpen={(v) => setDrawerId(v.id)}
              hasFilters={hasFilters}
              onReset={resetFilters}
            />
          </Card>
        </div>
      </div>

      {/* ——— 5) التفاصيل المساندة: الحركة اليومية + المصادر ——— */}
      {stats && (
        <div className="mb-8 grid gap-6 xl:grid-cols-2">
          <Card
            tone="sand"
            title="الحركة اليومية"
            subtitle="أعمدة: الجلسات · خط أخضر: المحادثات · خط برونزي: التحويلات"
            actions={
              <div className="flex flex-wrap gap-4 text-[12px] text-ink-soft">
                <span className="flex items-center gap-1.5"><i className="inline-block size-3 bg-sand-deep" />الجلسات</span>
                <span className="flex items-center gap-1.5"><i className="inline-block h-0.5 w-4 bg-calm" />المحادثات</span>
                <span className="flex items-center gap-1.5"><i className="inline-block h-0.5 w-4 bg-bronze" />التحويلات</span>
              </div>
            }
          >
            {stats.by_day.length ? <TrendChart days={stats.by_day} /> : <EmptyState title="لا توجد بيانات بعد" text="ستظهر الحركة هنا فور وصول أول زيارة." />}
          </Card>

          <Card tone="calm" title="المصادر والحملات" subtitle="بحسب وسائط UTM أو معرّف النقرة للفترة المختارة.">
            {stats.by_source.length === 0 ? (
              <EmptyState title="لا مصادر بعد" text="ستظهر مصادر الزيارات هنا بعد أول زيارة من حملة." />
            ) : (
              <div className="overflow-x-auto">
                <table className="adm-table w-full text-[14px]">
                  <thead>
                    <tr className="border-y border-line bg-sand/50 text-[12px] text-ink-soft">
                      <th className="px-3 py-2 text-start font-medium">المصدر</th>
                      <th className="px-2 py-2 text-start font-medium">الحملة</th>
                      <th className="px-2 py-2 text-end font-medium">جلسات</th>
                      <th className="px-2 py-2 text-end font-medium">تحويلات</th>
                      <th className="px-3 py-2 text-end font-medium">نسبة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.by_source.map((s, i) => (
                      <tr key={i} className="border-b border-line/70 last:border-0">
                        <td className="px-3 py-2.5 font-medium" dir="auto">{s.source}</td>
                        <td className="px-2 py-2.5 text-ink-soft" dir="auto">{s.campaign}</td>
                        <td className="px-2 py-2.5 text-end tabular-nums">{num(s.sessions)}</td>
                        <td className="px-2 py-2.5 text-end tabular-nums">{num(s.handoffs)}</td>
                        <td className="px-3 py-2.5 text-end tabular-nums text-ink-soft">{s.sessions > 0 ? `${Math.round((s.handoffs / s.sessions) * 100)}%` : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      <HealthCard />

      <Card title="اختصارات سريعة" subtitle="أكثر الصفحات استخداماً — بضغطة واحدة." tone="ink">
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {QUICK_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="flex min-h-[3.75rem] items-center gap-3 border border-line px-3.5 py-2.5 text-ink transition-colors hover:border-[var(--adm-accent)] hover:bg-[#171716]"
            >
              <span className="grid size-9 shrink-0 place-items-center border border-line bg-[#0e0e0d] text-[#e36a7e]"><l.Icon className="size-5" /></span>
              <span className="min-w-0">
                <span className="block text-[14px] font-semibold leading-tight text-ink">{l.label}</span>
                <span className="mt-0.5 block text-[12px] leading-tight text-ink-soft">{l.desc}</span>
              </span>
            </Link>
          ))}
        </div>
      </Card>

      {/* ——— 5) درج تفاصيل الزائر ——— */}
      {drawerVisitor && <VisitorDrawer visitor={drawerVisitor} waNumber={waNumber} onClose={() => setDrawerId(null)} />}
    </>
  );
}
