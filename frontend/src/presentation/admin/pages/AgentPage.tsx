"use client";

import Link from "next/link";
import {
  AcademicCapIcon, ArrowPathIcon, ChatBubbleLeftRightIcon, CpuChipIcon, ExclamationTriangleIcon, LightBulbIcon,
  MegaphoneIcon, PhoneArrowUpRightIcon, QuestionMarkCircleIcon, SparklesIcon, UserGroupIcon,
} from "@heroicons/react/24/outline";
import type { AgentOverview } from "@/domain/admin/types";
import { fmtAgo, fmtDate } from "@/domain/admin/labels";
import { get } from "@/infrastructure/admin/AdminHttpClient";
import { useResource } from "@/application/admin/useResource";
import { useDateRange } from "@/presentation/admin/date-range";
import DatePresetBar from "@/presentation/admin/DatePresetBar";
import {
  Badge, Btn, Card, EmptyState, ErrorState, LoadingBlock, PageHeader, StatCard, StaleNotice,
} from "@/presentation/admin/primitives";

const STATUS_LABEL: Record<string, string> = {
  applied: "مطبَّق",
  pending: "بانتظار موافقتك",
  rejected: "مرفوض",
  skipped: "بلا تحليل",
  failed: "فشل",
  queued: "في الطابور",
  running: "يقرأ المحادثات الآن",
};

export default function AgentPage() {
  const { qs } = useDateRange();
  const { data, error, staleError, loading, refresh, reload } = useResource(() => get<AgentOverview>(`/admin/agent?${qs}`), [qs], 30000);

  if (loading && !data) return <LoadingBlock label="جارٍ تحليل بيانات الوكيلة…" />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const t = data.totals;
  const maxTopic = Math.max(1, ...data.top_topics.map((x) => x.count));
  const maxQ = Math.max(1, ...data.top_questions.map((x) => x.count));

  return (
    <>
      <PageHeader
        eyebrow="مساحة نهلى · الوكيلة الذكية"
        title="ذكاء الوكيلة"
        subtitle="كل ما تعلّمته «أمينة» عن استقبال العميلات: من وصلت، وش كتبت، كم أكملت بياناتها، وين تحتاج متابعة، وما المواضيع والأسئلة الأكثر تكراراً وفجوات المعرفة. كل الأرقام حقيقية من محادثاتك وتتحدّث تلقائياً."
        actions={
          <>
            <Btn variant="ghost" size="sm" onClick={() => refresh()}>
              <ArrowPathIcon className="size-4" />تحديث
            </Btn>
            <Link href="/admin/learning" className="adm-btn adm-btn--primary adm-btn--sm">
              <AcademicCapIcon className="size-4" />التدريب والأدلة
            </Link>
          </>
        }
      />

      <StaleNotice message={staleError} />
      <DatePresetBar />

      <div className="mb-8 grid grid-cols-2 gap-x-4 gap-y-5 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="كل المحادثات" value={t.conversations} hint={`${t.new_24h} جديدة خلال 24 ساعة`} icon={<ChatBubbleLeftRightIcon className="size-4" />} index={0} />
        <StatCard label="عميلات جديدات (24 ساعة)" value={t.new_24h} hint={`${t.new_7d} خلال أسبوع`} icon={<UserGroupIcon className="size-4" />} index={1} />
        <StatCard label="وصلن إلى واتساب" value={t.whatsapp_received_events} hint={`${t.whatsapp_conversations} محادثة واتساب مباشرة`} icon={<PhoneArrowUpRightIcon className="size-4" />} index={2} tone="calm" />
        <StatCard label="مشتريات (أول مرة)" value={t.buyers} hint="دفعن مرة واحدة على الأقل" icon={<SparklesIcon className="size-4" />} index={3} tone="bronze" />
        <StatCard label="زبونات مميّزات" value={t.vips} hint="دفعن مرتين أو أكثر" icon={<SparklesIcon className="size-4" />} index={4} tone="bronze" />
        <StatCard label="اكتمال ملف الاستقبال" value={`${data.intake.avg_completeness}%`} hint={`${data.intake.filled_conversations} محادثة فيها الاسم والموضوع`} icon={<CpuChipIcon className="size-4" />} index={5} />
      </div>

      <div className="space-y-8">
        {/* ——— المواضيع الأكثر تكراراً ——— */}
        <div className="grid gap-8 xl:grid-cols-2">
          <Card
            tone="sand"
            title="أكثر المواضيع التي تسأل عنها العميلات"
            subtitle="تُستخرج من ملف الاستقبال المحفوظ لكل محادثة (وكذلك من الرسائل إن لم يوجد ملف)."
            icon={<LightBulbIcon className="size-5" />}
          >
            {data.top_topics.length === 0 ? (
              <EmptyState title="لا توجد مواضيع بعد" text="ستظهر هنا أول ما تكتب زبونة عن موضوعها (جلب الحبيب، سحر، خلافات…)." />
            ) : (
              <ul className="space-y-3">
                {data.top_topics.map((x) => (
                  <li key={x.topic}>
                    <div className="mb-1 flex items-baseline justify-between gap-3 text-[14px]">
                      <span className="font-semibold text-ink">{x.topic}</span>
                      <span className="tabular-nums text-ink-soft">{x.count}</span>
                    </div>
                    <div className="h-2 bg-[var(--adm-surface-2)]">
                      <div className="h-full bg-[var(--adm-accent)]" style={{ width: `${Math.max(3, (x.count / maxTopic) * 100)}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* ——— المراحل الحالية ——— */}
          <Card
            tone="calm"
            title="مراحل المحادثات الآن"
            subtitle="مرحلة كل محادثة محفوظة في الخادم وتتحدّث مع كل رسالة (استقبال، تفاصيل، جاهزة للشيخة…)."
            icon={<CpuChipIcon className="size-5" />}
          >
            {data.stages.length === 0 ? (
              <EmptyState title="لا مراحل بعد" />
            ) : (
              <ul className="divide-y divide-line">
                {data.stages.map((s) => (
                  <li key={s.key} className="flex items-center justify-between gap-3 py-3 text-[14px]">
                    <span className="font-medium text-ink">{s.label}</span>
                    <span className="inline-flex items-center gap-2">
                      <span className="h-1.5 w-20 bg-[var(--adm-surface-2)]">
                        <span className="block h-full bg-[var(--adm-text)]" style={{ width: `${Math.max(6, (s.count / Math.max(1, data.totals.conversations)) * 100)}%` }} />
                      </span>
                      <b className="w-10 text-end tabular-nums">{s.count}</b>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* ——— الأسئلة الأكثر تكراراً ——— */}
        <Card
          title="أكثر الأسئلة تكراراً"
          subtitle="أكثر الرسائل تشابهاً التي كتبتها الزبونات (بدون بيانات شخصية)."
          icon={<QuestionMarkCircleIcon className="size-5" />}
        >
          {data.top_questions.length === 0 ? (
            <EmptyState title="لا أسئلة مسجّلة بعد" />
          ) : (
            <ul className="space-y-3">
              {data.top_questions.map((q) => (
                <li key={q.question} className="grid gap-2 sm:grid-cols-[1fr_10rem_2.5rem] sm:items-center">
                  <p className="min-w-0 break-words text-[14px] leading-7 text-ink" dir="auto">«{q.question}»</p>
                  <span className="h-1.5 bg-[var(--adm-surface-2)]">
                    <span className="block h-full bg-[var(--adm-accent)]" style={{ width: `${Math.max(4, (q.count / maxQ) * 100)}%` }} />
                  </span>
                  <b className="text-end text-[13px] tabular-nums text-ink-soft">{q.count}</b>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* ——— بحاجة إلى متابعة ——— */}
        <Card
          tone="sand"
          title="محادثات تحتاج متابعة"
          subtitle="بانتظار رد، أو بيدكِ، أو فيها رسالة بلا إجابة."
          icon={<ExclamationTriangleIcon className="size-5" />}
          actions={<Badge tone={data.needs_followup.length ? "bronze" : "neutral"}>{data.needs_followup.length}</Badge>}
        >
          {data.needs_followup.length === 0 ? (
            <EmptyState title="لا شيء يحتاج متابعة الآن" text="كل المحادثات إما مغطّاة بالمساعد أو مغلقة." />
          ) : (
            <ul className="divide-y divide-line">
              {data.needs_followup.map((x) => (
                <li key={x.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-[14px]">
                  <span className="grid size-8 shrink-0 place-items-center border border-line text-[11px] font-bold text-ink-soft">#{x.id}</span>
                  <span className="font-semibold text-ink">{x.name}</span>
                  <span className="text-ink-soft" dir="ltr">{x.ref_code}</span>
                  <Badge tone="neutral">{x.channel === "whatsapp" ? "واتساب" : "الموقع"}</Badge>
                  <Badge tone="bronze">{x.reason}</Badge>
                  <span className="text-[12.5px] text-ink-soft">{x.stage_label}</span>
                  <span className="ms-auto text-[12px] text-ink-soft">{x.last_message_at ? fmtAgo(x.last_message_at) : ""}</span>
                  <Link href="/admin/conversations" className="text-[13px] font-semibold text-[#C4003C] hover:underline">فتح المحادثات ←</Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="grid gap-8 xl:grid-cols-2">
          {/* ——— فجوات المعرفة ——— */}
          <Card
            title="فجوات المعرفة (اقتراحات التدريب)"
            subtitle="أسئلة/مواضيع تكشف نقصاً في قاعدة المعرفة — راجعيها وأضيفيها من صفحة المعرفة."
            icon={<MegaphoneIcon className="size-5" />}
            actions={<Link href="/admin/knowledge" className="adm-btn adm-btn--secondary adm-btn--sm">مكتبة المعرفة</Link>}
          >
            {data.knowledge_gaps.length === 0 ? (
              <EmptyState title="لا فجوات مسجّلة" text="عندما يقترح التدريب معرفة جديدة ستظهر هنا." />
            ) : (
              <ul className="space-y-3">
                {data.knowledge_gaps.map((g, i) => (
                  <li key={`${g.title}-${i}`} className="border-s-2 border-[var(--adm-accent)] ps-3">
                    <p className="text-[14px] font-semibold text-ink">{g.title}</p>
                    <p className="mt-0.5 text-[13px] leading-6 text-ink-soft">{g.content}</p>
                    {g.run_date && <p className="mt-0.5 text-[11.5px] text-ink-soft/80">من تدريب {g.run_date}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* ——— جودة الردود ——— */}
          <Card
            title="جودة الردود"
            subtitle="أرقام مباشرة من الرسائل المخزّنة."
            icon={<SparklesIcon className="size-5" />}
          >
            <dl className="divide-y divide-line">
              {([
                ["رسائل الزبونات", String(data.reply_quality.user_messages)],
                ["ردود المساعدة", String(data.reply_quality.assistant_messages)],
                ["نسبة الردود للرسائل", `${data.reply_quality.reply_ratio}%`],
                ["ردود احتياطية عند تعطّل النموذج", String(data.reply_quality.fallback_replies)],
                ["محادثات شاركت موقعها", String(t.geo_shared)],
                ["تحويلات واتساب (كل التاريخ)", String(t.whatsapp_received_events)],
              ] as [string, string][]).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-3 py-3 text-[14px]">
                  <dt className="text-ink-soft">{k}</dt>
                  <dd className="font-semibold tabular-nums text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>

        {/* ——— آخر دورات التعلّم ——— */}
        <Card
          title="آخر دورات التعلّم"
          subtitle={`${data.learning.runs_total} دورة مسجّلة · ${data.learning.pending} بانتظار موافقتك · ${data.learning.applied} مطبَّقة · ${data.learning.running} قيد التشغيل`}
          icon={<AcademicCapIcon className="size-5" />}
          actions={<Link href="/admin/learning" className="adm-btn adm-btn--secondary adm-btn--sm">كل الدورات والقرارات</Link>}
        >
          {data.learning.recent.length === 0 ? (
            <EmptyState title="لا دورات تعلّم بعد" text="شغّلي «تدريب الآن» من صفحة التدريب وسيظهر هنا ما تعلّمته الوكيلة." />
          ) : (
            <ul className="divide-y divide-line">
              {data.learning.recent.map((l) => (
                <li key={l.id} className="py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <b className="text-[14px]">{l.run_date ?? fmtDate(l.created_at)}</b>
                    <Badge tone={l.status === "applied" ? "success" : l.status === "pending" || l.status === "running" || l.status === "queued" ? "warning" : l.status === "failed" || l.status === "rejected" ? "error" : "neutral"}>{STATUS_LABEL[l.status] ?? l.status}</Badge>
                    {l.kind === "deep" && <Badge tone="bronze">تدريب عميق</Badge>}
                    <span className="text-[12.5px] text-ink-soft">{l.conversations_analyzed} محادثة · {l.messages_analyzed} رسالة · {l.rules_count} قاعدة</span>
                    <span className="ms-auto text-[12px] text-ink-soft">{fmtAgo(l.created_at)}</span>
                  </div>
                  {l.summary && <p className="mt-1.5 text-[13px] leading-6 text-ink-soft">{l.summary}</p>}
                  {l.progress && <p className="mt-1 text-[12.5px] font-medium text-[#C4003C]">{l.progress}</p>}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="كيف تتعلّم الوكيلة وتتحسّن؟"
          subtitle="دورة التعلّم تعمل تلقائياً كل فجر، ويمكن تشغيلها يدوياً، ولا يُطبَّق أي تغيير إلا بموافقتك."
          icon={<AcademicCapIcon className="size-5" />}
        >
          <ol className="list-decimal space-y-2 ps-5 text-[14px] leading-7 text-ink-soft">
            <li>تجميع المحادثات والرسائل (الموقع + واتساب) مع احترام الخصوصية.</li>
            <li>تحليلها لاستخراج الأنماط اللغوية، الأسئلة المتكررة، ومواضع التعثّر.</li>
            <li>استخراج قواعد أسلوب ومعرفة مقترحة — تظهر هنا وفي صفحة التدريب بانتظار موافقتك.</li>
            <li>مراجعتك واعتمادك قبل أي تطبيق.</li>
            <li>تشغيل الوكيلة بالقواعد المعتمدة ومراقبة النتائج في هذه اللوحة.</li>
          </ol>
        </Card>
      </div>
    </>
  );
}
