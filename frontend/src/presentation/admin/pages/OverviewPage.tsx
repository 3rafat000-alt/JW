"use client";

import { ArrowDownIcon, ArrowUpIcon } from "@heroicons/react/24/outline";
import type { Stats } from "@/domain/admin/types";
import { num } from "@/domain/admin/labels";
import { get } from "@/infrastructure/admin/AdminHttpClient";
import { useResource } from "@/application/admin/useResource";
import { useDateRange } from "@/presentation/admin/date-range";
import { fmtRange, spanDays } from "@/domain/admin/dateRange";
import { Card, EmptyState, ErrorState, LoadingBlock, PageHeader, StaleNotice, cx } from "@/presentation/admin/primitives";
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

export default function OverviewPage() {
  const { range, qs, prevQs } = useDateRange();
  const { data, error, staleError, loading, reload } = useResource(() => get<Stats>(`/admin/stats?${qs}`), [qs]);
  const prev = useResource(() => (prevQs ? get<Stats>(`/admin/stats?${prevQs}`) : Promise.resolve(null)), [prevQs]);
  const p = prevQs ? prev.data?.totals : undefined;

  const cards = data && [
    { k: "الزيارات للمحادثة", v: data.totals.sessions, hint: "جلسات الموقع", prev: p?.sessions },
    { k: "محادثات بدأت", v: data.totals.conversations, hint: "كتبت للمساعد", prev: p?.conversations },
    { k: "نقرات واتساب", v: data.totals.whatsapp_clicks, hint: "ضغطت الزر", prev: p?.whatsapp_clicks },
    { k: "تحويلات لواتساب", v: data.totals.handoffs, hint: "انتقلت للشيخة", prev: p?.handoffs },
    { k: "عميلات مؤهَّلات", v: data.totals.qualified, hint: "حالات جادّة", prev: p?.qualified },
    { k: "محادثات واتساب", v: data.totals.whatsapp_conversations, hint: "وصلت فعلاً", prev: p?.whatsapp_conversations },
  ];
  const t = data?.totals;
  const funnel = t && [
    { label: "الجلسات", v: t.sessions },
    { label: "المحادثات", v: t.conversations },
    { label: "نقرات واتساب", v: t.whatsapp_clicks },
    { label: "التحويلات", v: t.handoffs },
    { label: "المؤهَّلات", v: t.qualified },
  ];

  return (
    <>
      <PageHeader
        title="لوحة المتابعة"
        subtitle={`كيف تتحول الزيارات إلى محادثات ثم إلى واتساب. الفترة: ${fmtRange(range)} (${spanDays(range.from, range.to)} يوماً).`}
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
              {cards.map((c) => (
                <Card key={c.k} className="!p-4">
                  <p className="text-[13px] text-ink-soft">{c.k}</p>
                  <p className="mt-1 text-3xl font-semibold tabular-nums">{num(c.v)}</p>
                  <p className="text-[12px] text-ink-soft/80">{c.hint}</p>
                  <Delta cur={c.v} prev={c.prev} />
                </Card>
              ))}
            </div>

            <Card>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">الحركة اليومية</h2>
                <div className="flex gap-4 text-[13px] text-ink-soft">
                  <span className="flex items-center gap-1.5"><i className="inline-block size-3 rounded-sm bg-sand-deep" />الجلسات</span>
                  <span className="flex items-center gap-1.5"><i className="inline-block h-0.5 w-4 bg-calm" />المحادثات</span>
                  <span className="flex items-center gap-1.5"><i className="inline-block h-0.5 w-4 bg-bronze" />التحويلات</span>
                </div>
              </div>
              {data.by_day.length ? <TrendChart days={data.by_day} /> : <EmptyState title="لا توجد بيانات بعد" text="ستظهر الحركة هنا فور وصول أول زيارة." />}
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <h2 className="mb-4 font-semibold">مسار التحويل</h2>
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
                          <div className="h-full rounded-full bg-calm" style={{ width: `${Math.max(2, (f.v / base) * 100)}%`, opacity: 1 - i * 0.14 }} />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </Card>

              <Card pad={false}>
                <h2 className="p-5 pb-3 font-semibold">المصادر والحملات</h2>
                {data.by_source.length === 0 ? (
                  <EmptyState title="لا مصادر بعد" />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-[15px]">
                      <thead>
                        <tr className="border-y border-line bg-sand/50 text-[13px] text-ink-soft">
                          <th className="px-5 py-2 text-start font-medium">المصدر</th>
                          <th className="px-2 py-2 text-start font-medium">الحملة</th>
                          <th className="px-2 py-2 text-end font-medium">جلسات</th>
                          <th className="px-5 py-2 text-end font-medium">تحويلات</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.by_source.map((s, i) => (
                          <tr key={i} className="border-b border-line/70 last:border-0">
                            <td className="px-5 py-2.5 font-medium" dir="auto">{s.source}</td>
                            <td className="px-2 py-2.5 text-ink-soft" dir="auto">{s.campaign}</td>
                            <td className="px-2 py-2.5 text-end tabular-nums">{num(s.sessions)}</td>
                            <td className="px-5 py-2.5 text-end tabular-nums">{num(s.handoffs)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </div>
          </div>
        )
      )}
    </>
  );
}
