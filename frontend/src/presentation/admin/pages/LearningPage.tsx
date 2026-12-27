"use client";

import { useMemo } from "react";
import { PlayIcon } from "@heroicons/react/24/outline";
import type { LearningLog } from "@/domain/admin/types";
import { fmtDate } from "@/domain/admin/labels";
import { get, post } from "@/infrastructure/admin/AdminHttpClient";
import { useResource } from "@/application/admin/useResource";
import { useDateRange } from "@/presentation/admin/date-range";
import DatePresetBar from "@/presentation/admin/DatePresetBar";
import {
  Badge, Btn, Card, EmptyState, ErrorState, LoadingBlock, PageHeader, StatCard, StaleNotice, useToast,
} from "@/presentation/admin/primitives";

const STATUS: Record<LearningLog["status"], { label: string; tone: "calm" | "bronze" | "neutral" }> = {
  applied: { label: "مطبَّق", tone: "calm" },
  pending: { label: "بانتظار موافقتك", tone: "bronze" },
  rejected: { label: "مرفوض", tone: "neutral" },
  skipped: { label: "بلا تحليل", tone: "neutral" },
  failed: { label: "فشل", tone: "bronze" },
  queued: { label: "في الطابور", tone: "neutral" },
  running: { label: "يقرأ المحادثات الآن", tone: "calm" },
};

export default function LearningPage() {
  const toast = useToast();
  const { range } = useDateRange();
  const { data: allLogs, error, staleError, loading, reload } = useResource(() => get<LearningLog[]>("/admin/learning"), [], 6000);
  // فلترة سجل التدريب حسب الفترة المختارة (آخر ساعة/12 ساعة/اليوم/أمس/آخر 7 أيام…).
  const data = useMemo(() => {
    const list = allLogs ?? [];
    return list.filter((l) => {
      const d = String(l.run_date ?? "").slice(0, 10);
      return d !== "" && d >= range.from && d <= range.to;
    });
  }, [allLogs, range.from, range.to]);
  const hasAnyLogs = (allLogs?.length ?? 0) > 0;

  async function runNow() {
    try {
      await post("/admin/learning/run");
      toast("ok", "بدأ التدريب العميق: يقرأ كل المحادثات (الموقع وواتساب بما فيها القديمة) في الخلفية. يمكنكِ إغلاق الصفحة، وستجدين القواعد المقترحة هنا لتوافقي عليها.");
      reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّر التدريب الآن");
    }
  }

  async function decide(id: number, action: "approve" | "reject") {
    try {
      await post(`/admin/learning/${id}/${action}`);
      toast("ok", action === "approve" ? "طُبّقت القواعد على أسلوب المساعدة." : "رُفضت القواعد ولن تُطبَّق.");
      reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّر تنفيذ القرار");
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="التعلّم المستمر"
        title="التعلّم اليومي"
        subtitle="«تدريب الآن» يقرأ كل المحادثات المحفوظة (الموقع وواتساب بما فيها القديمة) ليفهم ما قاد الزبونة إلى الحجز وما عطّلها وأين تتعثّر المحادثة، ثم تُقترح عليكِ قواعد جديدة. وكل فجر يُحلَّل أمس تلقائياً. لا شيء يُطبَّق إلا بموافقتك."
        actions={
          <Btn variant="primary" onClick={runNow} disabled={!!data?.some((l) => l.status === "queued" || l.status === "running")}>
            <PlayIcon className="size-5" />تدريب الآن
          </Btn>
        }
      />

      <DatePresetBar />

      <Card tone="calm" className="mb-5">
        <p className="text-[15px] leading-7 text-ink-soft">
          <b className="text-ink">كيف يعمل؟</b> الساعة 04:30 يقرأ النظام محادثات اليوم السابق (موقعاً وواتساب)، يقارن المسارات التي وصلت إلى «حجزت جلسة» بالمسارات التي انقطعت، ويستخرج قواعد عملية مثل: «عالجي اعتراض السعر بالإشارة إلى السرّية والمتابعة المباشرة». القواعد المقترحة تنتظر موافقتك هنا؛ ما توافقين عليه يُضاف إلى أسلوب المساعد بحد أقصى 20 قاعدة، وما ترفضينه لا يُطبَّق أبداً.
        </p>
      </Card>

      <StaleNotice message={staleError} />

      {!!data?.length && (
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="جلسات التدريب" value={data.length} />
          <StatCard label="بانتظار موافقتكِ" value={data.filter((l) => l.status === "pending").length} tone="bronze" />
          <StatCard label="مطبَّقة" value={data.filter((l) => l.status === "applied").length} tone="calm" />
          <StatCard
            label="آخر تدريب"
            value={<span className="text-[1.05rem]">{data[0] ? fmtDate(data[0].run_date, false) : "—"}</span>}
            hint={data[0] ? `${data[0].conversations_analyzed} محادثة · ${data[0].messages_analyzed} رسالة` : undefined}
          />
        </div>
      )}

      {loading && !allLogs ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data.length ? (
        <EmptyState
          title={hasAnyLogs ? "لا تدريب في هذه الفترة" : "لا تدريب بعد"}
          text={hasAnyLogs ? "جرّبي اختيار فترة أوسع من شريط الفترة أعلى الصفحة." : "سيظهر السجل بعد أول جلسة تحليل (04:30 يومياً) أو حين تضغطين «تدريب الآن»."}
        />
      ) : (
        <div className="space-y-4">
          {data.map((log) => (
            <Card key={log.id} tone={log.status === "pending" ? "sand" : "paper"}>
              <div className="flex flex-wrap items-center gap-3 border-b border-line pb-3">
                <p className="font-semibold">{fmtDate(log.run_date, false)}</p>
                <Badge tone={STATUS[log.status].tone}>{STATUS[log.status].label}</Badge>
                {log.kind === "deep" && <Badge tone="bronze">تدريب عميق</Badge>}
                <p className="text-[13px] text-ink-soft">{log.conversations_analyzed} محادثة · {log.messages_analyzed} رسالة</p>
              </div>
              {!!log.progress && <p className="mt-3 text-[14px] font-medium text-calm-deep">{log.progress}</p>}
              {log.summary && <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{log.summary}</p>}
              {!!log.applied_rules?.length && (
                <div className="mt-3">
                  <p className="mb-1.5 text-[13px] font-semibold text-bronze-deep">
                    {log.status === "pending" ? "قواعد مقترحة (لم تُطبَّق بعد)" : "قواعد طُبِّقت في أسلوب المساعد"}
                  </p>
                  <ul className="space-y-1.5">
                    {log.applied_rules.slice(-8).map((r, i) => (
                      <li key={i} className="rounded-lg bg-sand/60 px-3 py-2 text-[14px] leading-relaxed">{r}</li>
                    ))}
                  </ul>
                </div>
              )}
              {log.status === "pending" && (
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <Btn variant="primary" onClick={() => decide(log.id, "approve")}>موافقة وتطبيق</Btn>
                  <Btn onClick={() => decide(log.id, "reject")}>رفض</Btn>
                </div>
              )}
              {!!log.suggested_knowledge?.length && (
                <div className="mt-3">
                  <p className="mb-1.5 text-[13px] font-semibold text-bronze-deep">مقترحات معرفة (راجعيها واعتمديها من صفحة المعرفة)</p>
                  <ul className="space-y-1.5">
                    {log.suggested_knowledge.map((k, i) => (
                      <li key={i} className="rounded-lg border border-line px-3 py-2 text-[14px]">
                        <b>{k.title}</b>
                        <p className="mt-1 leading-6 text-ink-soft">{k.content}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
