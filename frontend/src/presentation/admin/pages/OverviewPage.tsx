"use client";

import Link from "next/link";
import {
  ArrowDownIcon, ArrowPathIcon, ArrowTrendingUpIcon, ArrowUpIcon, ChatBubbleLeftRightIcon, CursorArrowRaysIcon,
  DevicePhoneMobileIcon, MapPinIcon, MegaphoneIcon, QrCodeIcon, SparklesIcon,
} from "@heroicons/react/24/outline";
import type { Stats } from "@/domain/admin/types";
import { num } from "@/domain/admin/labels";
import { get } from "@/infrastructure/admin/AdminHttpClient";
import { useResource } from "@/application/admin/useResource";
import { useDateRange } from "@/presentation/admin/date-range";
import { fmtRange, spanDays } from "@/domain/admin/dateRange";
import { Btn, Card, EmptyState, ErrorState, LoadingBlock, PageHeader, StatCard, StaleNotice, cx } from "@/presentation/admin/primitives";
import { TrendChart } from "@/presentation/admin/trend-chart";
import HealthCard from "@/presentation/admin/HealthCard";
import LiveVisitors from "@/presentation/admin/LiveVisitors";

/** نسبة التغيّر عن الفترة السابقة (سهم + إشارة + كلمة، لا لون وحده). */
function Delta({ cur, prev }: { cur: number; prev: number | undefined }) {
  if (prev === undefined) return null;
  if (prev === 0) return <p className="mt-1 text-[12px] text-ink-soft">{cur > 0 ? "جديد هذه الفترة" : "بلا تغيّر"}</p>;
  const pct = Math.round(((cur - prev) / prev) * 100);
  if (pct === 0) return <p className="mt-1 text-[12px] text-ink-soft">بلا تغيّر · كانت {num(prev)}</p>;
  const up = pct > 0;
  const Icon = up ? ArrowUpIcon : ArrowDownIcon;
  return (
    <p className={cx("mt-1 flex items-center gap-1 text-[12px] font-medium", up ? "text-calm-deep" : "text-danger")}>
      <Icon className="size-3.5" aria-hidden="true" />
      <span dir="ltr">{up ? "+" : ""}{pct}%</span>
      <span className="font-normal text-ink-soft">كانت {num(prev)}</span>
    </p>
  );
}

const QUICK_LINKS = [
  { href: "/admin/visitors", label: "الزيارات والمواقع", desc: "الزوار الآن وإحداثياتهم", icon: MapPinIcon },
  { href: "/admin/conversations", label: "المحادثات", desc: "اقرئي وتولّاي المحادثات", icon: ChatBubbleLeftRightIcon },
  { href: "/admin/whatsapp", label: "ربط واتساب", desc: "الحالة، QR، والتشخيص", icon: QrCodeIcon },
  { href: "/admin/assistant", label: "المساعد", desc: "الشخصية والنبرة والقواعد", icon: SparklesIcon },
  { href: "/admin/conversions", label: "التحويلات وGoogle", desc: "سجل الإحالات والورقة", icon: ArrowTrendingUpIcon },
  { href: "/admin/ads", label: "وكيل الإعلانات", desc: "تقرير الحملة والاقتراحات", icon: MegaphoneIcon },
];

export default function OverviewPage() {
  const { range, qs, prevQs } = useDateRange();
  const { data, error, staleError, loading, reload, refresh } = useResource(() => get<Stats>(`/admin/stats?${qs}`), [qs]);
  const prev = useResource(() => (prevQs ? get<Stats>(`/admin/stats?${prevQs}`) : Promise.resolve(null)), [prevQs]);
  const p = prevQs ? prev.data?.totals : undefined;

  const cards = data && [
    { k: "الزيارات للمحادثة", v: data.totals.sessions, hint: "جلسات الموقع", prev: p?.sessions, icon: <DevicePhoneMobileIcon className="size-4" />, tone: "default" as const },
    { k: "محادثات بدأت", v: data.totals.conversations, hint: "كتبت للمساعد", prev: p?.conversations, icon: <ChatBubbleLeftRightIcon className="size-4" />, tone: "default" as const },
    { k: "نقرات واتساب", v: data.totals.whatsapp_clicks, hint: "ضغطت الزر", prev: p?.whatsapp_clicks, icon: <CursorArrowRaysIcon className="size-4" />, tone: "bronze" as const },
    { k: "تحويلات لواتساب", v: data.totals.handoffs, hint: "انتقلت للشيخة", prev: p?.handoffs, icon: <DevicePhoneMobileIcon className="size-4" />, tone: "bronze" as const },
    { k: "عميلات مؤهَّلات", v: data.totals.qualified, hint: "حالات جادّة", prev: p?.qualified, icon: <SparklesIcon className="size-4" />, tone: "calm" as const },
    { k: "محادثات واتساب", v: data.totals.whatsapp_conversations, hint: "وصلت فعلاً", prev: p?.whatsapp_conversations, icon: <ChatBubbleLeftRightIcon className="size-4" />, tone: "calm" as const },
  ];
  const t = data?.totals;
  const funnel = t && [
    { label: "الجلسات", v: t.sessions },
    { label: "المحادثات", v: t.conversations },
    { label: "نقرات واتساب", v: t.whatsapp_clicks },
    { label: "التحويلات", v: t.handoffs },
    { label: "المؤهَّلات", v: t.qualified },
    { label: "وصلت واتساب", v: t.whatsapp_conversations },
  ];

  return (
    <>
      <PageHeader
        eyebrow="المتابعة اليومية · نظرة عامة"
        title="لوحة المتابعة"
        subtitle={`كيف تتحول الزيارات إلى محادثات ثم إلى واتساب. الفترة: ${fmtRange(range)} (${spanDays(range.from, range.to)} يوماً).`}
        actions={
          <Btn variant="ghost" size="sm" onClick={() => { reload(); void refresh(); }}>
            <ArrowPathIcon className="size-4" />تحديث
          </Btn>
        }
      />

      <LiveVisitors />
      <HealthCard />
      <StaleNotice message={staleError} />

      {loading && !data ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        data &&
        cards &&
        funnel && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
              {cards.map((c, i) => (
                <StatCard key={c.k} label={c.k} value={num(c.v)} hint={c.hint} icon={c.icon} tone={c.tone} index={i} delta={<Delta cur={c.v} prev={c.prev} />} />
              ))}
            </div>

            <Card
              title="الحركة اليومية"
              subtitle="أعمدة: الجلسات · خط أخضر: المحادثات · خط برونزي: التحويلات"
              actions={
                <div className="flex flex-wrap gap-4 text-[13px] text-ink-soft">
                  <span className="flex items-center gap-1.5"><i className="inline-block size-3 rounded-sm bg-sand-deep" />الجلسات</span>
                  <span className="flex items-center gap-1.5"><i className="inline-block h-0.5 w-4 bg-calm" />المحادثات</span>
                  <span className="flex items-center gap-1.5"><i className="inline-block h-0.5 w-4 bg-bronze" />التحويلات</span>
                </div>
              }
            >
              {data.by_day.length ? <TrendChart days={data.by_day} /> : <EmptyState title="لا توجد بيانات بعد" text="ستظهر الحركة هنا فور وصول أول زيارة." />}
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card title="مسار التحويل" subtitle="من الزيارة حتى وصول المحادثة لواتساب — مع نسبة كل خطوة." tone="sand">
                <ol className="space-y-3">
                  {funnel.map((f, i) => {
                    const base = funnel[0].v || 1;
                    const prevStep = i ? funnel[i - 1].v : 0;
                    return (
                      <li key={f.label}>
                        <div className="mb-1 flex items-baseline justify-between text-[15px]">
                          <span>{f.label}</span>
                          <span className="tabular-nums">
                            <b>{num(f.v)}</b>
                            {i > 0 && prevStep > 0 && (
                              <span className="ms-2 text-[13px] text-ink-soft">
                                <bdi>{Math.round((f.v / prevStep) * 100)}%</bdi> من السابق
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-sand">
                          <div className="h-full rounded-full bg-calm" style={{ width: `${Math.max(2, (f.v / base) * 100)}%`, opacity: 1 - i * 0.12 }} />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </Card>

              <Card title="المصادر والحملات" subtitle="بحسب وسائط UTM أو معرّف النقرة." tone="calm">
                {data.by_source.length === 0 ? (
                  <EmptyState title="لا مصادر بعد" text="ستظهر مصادر الزيارات هنا بعد أول زيارة من حملة." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="adm-table w-full text-[15px]">
                      <thead>
                        <tr className="border-y border-line bg-sand/50 text-[13px] text-ink-soft">
                          <th className="px-3 py-2 text-start font-medium">المصدر</th>
                          <th className="px-2 py-2 text-start font-medium">الحملة</th>
                          <th className="px-2 py-2 text-end font-medium">جلسات</th>
                          <th className="px-2 py-2 text-end font-medium">تحويلات</th>
                          <th className="px-3 py-2 text-end font-medium">نسبة التحويل</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.by_source.map((s, i) => (
                          <tr key={i} className="border-b border-line/70 last:border-0">
                            <td className="px-3 py-2.5 font-medium" dir="auto">{s.source}</td>
                            <td className="px-2 py-2.5 text-ink-soft" dir="auto">{s.campaign}</td>
                            <td className="px-2 py-2.5 text-end tabular-nums">{num(s.sessions)}</td>
                            <td className="px-2 py-2.5 text-end tabular-nums">{num(s.handoffs)}</td>
                            <td className="px-3 py-2.5 text-end tabular-nums text-ink-soft">
                              {s.sessions > 0 ? `${Math.round((s.handoffs / s.sessions) * 100)}%` : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </div>

            <Card title="اختصارات سريعة" subtitle="أكثر الصفحات استخداماً — بضغطة واحدة." tone="ink">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {QUICK_LINKS.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className="flex min-h-[4.25rem] items-center gap-3 rounded-2xl border border-line bg-white/70 px-4 py-3 transition-colors hover:border-bronze/50 hover:bg-sand/50"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sand text-bronze-deep"><l.icon className="size-5" /></span>
                    <span className="min-w-0">
                      <span className="block text-[15px] font-medium leading-tight text-ink">{l.label}</span>
                      <span className="mt-0.5 block text-[12px] leading-tight text-ink-soft">{l.desc}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </Card>
          </div>
        )
      )}
    </>
  );
}
