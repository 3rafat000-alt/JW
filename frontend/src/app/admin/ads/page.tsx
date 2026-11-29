"use client";
import { useState } from "react";
import { CheckIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { fmtDate, get, num, post } from "@/lib/admin-api";
import { Badge, Btn, Card, EmptyState, ErrorState, LoadingBlock, PageHeader, cx, useLoad, useToast } from "@/components/admin/ui";

type Kind = "negative" | "promotion" | "pause_keyword" | "budget" | "advice";
type Status = "pending" | "accepted" | "rejected" | "applied" | "failed";
interface Proposal {
  id: number; kind: Kind; title: string; status: Status; error: string | null;
  detail: Record<string, string | number>; created_at: string; decided_at: string | null; applied_at: string | null;
}
interface Totals { cost: number; clicks: number; impr: number; conv: number; cpa: number | null; ctr: number; cpc?: number | null }
interface Day { date: string; cost: number; clicks: number; impr: number; conv: number; cpc: number | null }
interface Slice { name: string; cost: number; clicks: number; conv: number }
interface Overview {
  report: null | {
    date: string; updated_at: string; insights: string[] | null;
    summary: null | { current_7d: Totals; previous_7d: Totals; devices: Slice[]; hours: Slice[]; ages: Slice[]; groups: Slice[]; days3?: Day[]; budget?: number | null };
  };
  proposals: Proposal[]; last_contact_at: string | null;
}

const KIND: Record<Kind, { label: string; tone: "calm" | "bronze" | "neutral" | "danger" }> = {
  negative: { label: "كلمات سلبية", tone: "danger" },
  promotion: { label: "كلمات رابحة", tone: "calm" },
  pause_keyword: { label: "إيقاف كلمات", tone: "bronze" },
  budget: { label: "ميزانية", tone: "bronze" },
  advice: { label: "نصائح", tone: "neutral" },
};
const STATUS: Record<Status, { label: string; tone: "calm" | "bronze" | "neutral" | "danger" }> = {
  pending: { label: "بانتظار قبولكِ", tone: "bronze" }, accepted: { label: "قُبل — يُنفَّذ قريباً", tone: "calm" },
  applied: { label: "نُفِّذ", tone: "calm" }, rejected: { label: "مرفوض", tone: "neutral" }, failed: { label: "تعذّر التنفيذ", tone: "danger" },
};
const BULK: Kind[] = ["negative", "promotion", "pause_keyword"];

function Delta({ cur, prev, lowerIsBetter }: { cur: number; prev: number; lowerIsBetter?: boolean }) {
  if (!prev) return null;
  const pct = Math.round(((cur - prev) / prev) * 100);
  if (pct === 0) return <span className="text-xs text-ink-soft">بلا تغيير</span>;
  const good = lowerIsBetter ? pct < 0 : pct > 0;
  return <span className={cx("text-xs font-medium", good ? "text-calm" : "text-danger")} dir="ltr">{pct > 0 ? "+" : ""}{pct}%</span>;
}

export default function AdsPage() {
  const toast = useToast();
  const { data, error, loading, reload } = useLoad(() => get<Overview>("/admin/ads"), [], 60000);
  const [busy, setBusy] = useState<string | null>(null);
  const [now] = useState(() => Date.now()); // لحظة فتح الصفحة (دالة نقيّة أثناء العرض)

  async function act(key: string, fn: () => Promise<unknown>, ok: string) {
    setBusy(key);
    try { await fn(); toast("ok", ok); reload(); } catch (e) { toast("err", e instanceof Error ? e.message : "تعذّر تنفيذ الطلب"); } finally { setBusy(null); }
  }

  if (loading && !data) return <LoadingBlock />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const pending = data.proposals.filter((p) => p.status === "pending");
  const inFlight = data.proposals.filter((p) => p.status === "accepted");
  const done = data.proposals.filter((p) => ["applied", "failed", "rejected"].includes(p.status));
  const s = data.report?.summary;
  const stale = !data.last_contact_at || now - new Date(data.last_contact_at).getTime() > 36 * 3600 * 1000;

  return (
    <>
      <PageHeader title="وكيل الإعلانات"
        subtitle="كل يوم الساعة 12 ظهراً بتوقيت تركيا يقرأ الوكيل تقرير الحملة ويحلّل عبارات البحث والجمهور، ثم يقترح عليكِ تحسينات هنا. لا يتغيّر شيء في حساب Google Ads إلا بعد أن تضغطي «قبول»." />

      {stale && (
        <Card className="mb-5 !border-bronze/40 !bg-[#f7efe4]">
          <p className="text-[15px] text-ink"><b>الوكيل لم يتصل منذ أكثر من يوم ونصف.</b> {data.last_contact_at ? `آخر اتصال: ${fmtDate(data.last_contact_at)}.` : "لم يتصل بعد."} تأكّدي من أن الجهاز المجدول يعمل.</p>
        </Card>
      )}

      {s && (
        <section aria-label="أداء الأسبوع" className="mb-6">
          <h2 className="mb-3 text-[17px] font-semibold text-ink">آخر 7 أيام مقابل الأسبوع الذي قبله</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {([
              ["الصرف (₺)", s.current_7d.cost, s.previous_7d.cost, true],
              ["النقرات", s.current_7d.clicks, s.previous_7d.clicks, false],
              ["متوسط سعر النقرة (₺)", s.current_7d.cpc ?? 0, s.previous_7d.cpc ?? 0, true],
              ["التحويلات", s.current_7d.conv, s.previous_7d.conv, false],
              ["تكلفة التحويل (₺)", s.current_7d.cpa ?? 0, s.previous_7d.cpa ?? 0, true],
            ] as [string, number, number, boolean][]).map(([label, cur, prev, low]) => (
              <Card key={label} className="!p-4">
                <p className="text-sm text-ink-soft">{label}</p>
                <p className="mt-1 text-2xl font-semibold text-ink" dir="ltr">{num(Math.round(cur))}</p>
                <Delta cur={cur} prev={prev} lowerIsBetter={low} />
              </Card>
            ))}
          </div>
          {!!s.days3?.length && (
            <Card className="mt-3 !p-4">
              <h3 className="mb-2 text-[15px] font-semibold text-ink">آخر أيام (يوماً بيوم){s.budget ? <span className="text-xs font-normal text-ink-soft"> · الميزانية اليومية {num(Math.round(s.budget))}₺</span> : null}</h3>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[28rem] text-sm">
                  <thead><tr className="text-ink-soft"><th className="py-1 text-start font-medium">اليوم</th><th className="text-start font-medium">ظهور</th><th className="text-start font-medium">نقرات</th><th className="text-start font-medium">سعر النقرة</th><th className="text-start font-medium">الصرف</th><th className="text-start font-medium">تحويلات</th></tr></thead>
                  <tbody>{s.days3.map((d) => (
                    <tr key={d.date} className="border-t border-line"><td className="py-1.5" dir="ltr">{d.date}</td><td dir="ltr">{num(d.impr)}</td><td dir="ltr">{num(d.clicks)}</td><td dir="ltr">{d.cpc ?? "—"}</td><td dir="ltr">{num(Math.round(d.cost))}₺</td><td dir="ltr">{d.conv}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            </Card>
          )}
        </section>
      )}

      {!!data.report?.insights?.length && (
        <Card className="mb-6">
          <h2 className="mb-2 text-[17px] font-semibold text-ink">ماذا فهم الوكيل اليوم</h2>
          <ul className="space-y-2 text-[15px] text-ink-soft">
            {data.report.insights.map((t, i) => <li key={i} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-bronze" />{t}</li>)}
          </ul>
          <p className="mt-3 text-xs text-ink-soft">تقرير {data.report.date} · {fmtDate(data.report.updated_at)}</p>
        </Card>
      )}

      {s && (
        <div className="mb-6 grid gap-3 lg:grid-cols-3">
          {([["الأجهزة", s.devices], ["الأعمار", s.ages], ["المجموعات الإعلانية", s.groups]] as [string, Slice[]][]).map(([t, rows]) => (
            <Card key={t} className="!p-4">
              <h3 className="mb-2 text-[15px] font-semibold text-ink">{t} <span className="text-xs font-normal text-ink-soft">(14 يوماً)</span></h3>
              <ul className="space-y-1.5 text-sm">
                {rows.slice(0, 6).map((r) => (
                  <li key={r.name} className="flex items-center justify-between gap-2">
                    <span className="truncate text-ink">{r.name}</span>
                    <span className="shrink-0 text-ink-soft" dir="ltr">{num(Math.round(r.cost))}₺ · {num(Math.round(r.conv))} تحويل</span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}

      <h2 className="mb-3 text-[17px] font-semibold text-ink">اقتراحات بانتظار قبولكِ ({pending.length})</h2>
      {!pending.length ? (
        <EmptyState title="لا اقتراحات معلّقة" text="سيظهر هنا ما يقترحه الوكيل بعد تحليله اليومي." />
      ) : (
        <div className="space-y-6">
          {(Object.keys(KIND) as Kind[]).map((k) => {
            const rows = pending.filter((p) => p.kind === k);
            if (!rows.length) return null;
            return (
              <section key={k}>
                <div className="mb-2 flex flex-wrap items-center gap-3">
                  <Badge tone={KIND[k].tone}>{KIND[k].label}</Badge><span className="text-sm text-ink-soft">{rows.length}</span>
                  {BULK.includes(k) && rows.length > 1 && (
                    <Btn size="sm" variant="primary" className="ms-auto" loading={busy === `all-${k}`}
                      onClick={() => { if (window.confirm(`قبول كل «${KIND[k].label}» (${rows.length})؟`)) void act(`all-${k}`, () => post("/admin/ads/proposals/accept-all", { kind: k }), "قُبلت جميعها وستُنفَّذ خلال دقائق."); }}>
                      <CheckIcon className="size-4" />قبول الكل
                    </Btn>
                  )}
                </div>
                <ul className="space-y-2">
                  {rows.map((p) => (
                    <li key={p.id}>
                      <Card className="!p-4">
                        <p className="text-[15px] font-medium text-ink">{p.title}</p>
                        {!!p.detail?.cost && <p className="mt-1 text-sm text-ink-soft">صرف {num(Math.round(Number(p.detail.cost)))}₺ · {num(Number(p.detail.clicks ?? 0))} نقرة{p.detail.term ? ` · عبارة البحث: «${p.detail.term}»` : ""}</p>}
                        {!!p.detail?.why && <p className="mt-1 text-sm text-ink-soft">{String(p.detail.why)}</p>}
                        <div className="mt-3 flex gap-2">
                          <Btn size="sm" variant="primary" loading={busy === `a${p.id}`} onClick={() => act(`a${p.id}`, () => post(`/admin/ads/proposals/${p.id}/accept`), p.kind === "advice" ? "تم الاطلاع." : "قُبل وسيُنفَّذ خلال دقائق.")}>
                            <CheckIcon className="size-4" />{p.kind === "advice" ? "اطّلعت" : "قبول"}
                          </Btn>
                          {p.kind !== "advice" && (
                            <Btn size="sm" variant="secondary" loading={busy === `r${p.id}`} onClick={() => act(`r${p.id}`, () => post(`/admin/ads/proposals/${p.id}/reject`), "رُفض ولن يُقترح مجدداً.")}>
                              <XMarkIcon className="size-4" />رفض
                            </Btn>
                          )}
                        </div>
                      </Card>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {!!inFlight.length && (
        <p className="mt-6 text-sm text-ink-soft">{inFlight.length} اقتراح مقبول ينتظر أن ينفّذه الوكيل في Google Ads (يتفقّد كل بضع دقائق).</p>
      )}

      {!!done.length && (
        <section className="mt-8">
          <h2 className="mb-3 text-[17px] font-semibold text-ink">السجل</h2>
          <Card pad={false}>
            <ul className="divide-y divide-line">
              {done.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-2 px-4 py-3 text-sm">
                  <Badge tone={STATUS[p.status].tone}>{STATUS[p.status].label}</Badge>
                  <span className="min-w-0 flex-1 text-ink">{p.title}</span>
                  {p.error && <span className="w-full text-xs text-danger">{p.error}</span>}
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}
    </>
  );
}
