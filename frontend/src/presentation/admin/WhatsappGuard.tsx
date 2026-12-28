"use client";

import Link from "next/link";
import { CheckCircleIcon, ExclamationTriangleIcon, MegaphoneIcon, PauseCircleIcon } from "@heroicons/react/24/outline";
import type { AdsGuardStatus, WhatsappStatus } from "@/domain/admin/types";
import { fmtDate } from "@/domain/admin/labels";
import { Badge, Card, cx } from "@/presentation/admin/primitives";

type GuardTone = "calm" | "warning" | "danger" | "neutral";

/** تحويل أكواد آخر إجراء الداخلية إلى عبارات عربية للعرض. */
const ACTION_LABELS: Record<string, string> = {
  disconnect_noted: "رُصد الانقطاع وبدأت مهلة الانتظار",
  unconfigured: "البيانات ناقصة — لم يُنفَّذ شيء",
  paused: "أُوقفت الحملات",
  pause_checked: "فحص الحملات — لا حملات مفعّلة",
  pause_failed: "تعذّر إيقاف الحملات",
  resumed: "استُؤنفت الحملات",
  resume_partial: "استُؤنف بعض الحملات وتعذّر بعضها",
  resume_unconfigured: "تعذّرت الاستعادة — البيانات ناقصة",
};
const actionLabel = (code: string | null) => (code ? (ACTION_LABELS[code] ?? "إجراء تلقائي") : "—");

export function guardStatusMeta(guard: AdsGuardStatus | undefined): { label: string; tone: GuardTone; detail: string } {
  if (!guard) return { label: "جارٍ الفحص", tone: "neutral", detail: "حالة حارس الإعلانات غير معروفة بعد." };
  switch (guard.status) {
    case "paused":
      return {
        label: "الحملات موقوفة",
        tone: "danger",
        detail: `أوقف الحارس ${guard.paused_campaigns.length} حملة لأن واتساب منقطع. ستُستأنف تلقائياً عند عودة الاتصال.`,
      };
    case "waiting":
      return {
        label: "بانتظار مهلة الانقطاع",
        tone: "warning",
        detail: guard.whatsapp_connected
          ? "واتساب متصل والحملات تعمل كالمعتاد."
          : `واتساب منقطع؛ سيوقف الحارس الحملات بعد مهلة ${guard.grace_seconds} ثانية من الانقطاع المستمر.`,
      };
    case "unconfigured":
      return {
        label: "غير مهيّأ بعد",
        tone: "warning",
        detail: "لا توجد بيانات ربط إعلانات Google في الخادم، لذلك لا يستطيع الحارس إيقاف الحملات تلقائياً بعد. لم يُوقَف شيء حتى الآن.",
      };
    case "disabled":
      return { label: "معطّل", tone: "neutral", detail: "حارس الإعلانات مطفأ من إعدادات الخادم (GOOGLE_ADS_GUARD_ENABLED)." };
    default:
      return { label: "الحملات تعمل", tone: "calm", detail: "واتساب متصل؛ لا شيء موقوف من الحارس." };
  }
}

export function AdsGuardDetails({ guard }: { guard: AdsGuardStatus | undefined }) {
  const meta = guardStatusMeta(guard);
  if (!guard) return <p className="text-[14px] text-ink-soft">جارٍ قراءة حالة حارس الإعلانات…</p>;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={meta.tone}>{meta.label}</Badge>
        <span className="text-[13px] text-ink-soft">
          آخر فحص للحارس: {fmtDate(guard.last_run_at)}
          {guard.last_action_at ? ` · آخر إجراء: ${actionLabel(guard.last_action)} (${fmtDate(guard.last_action_at)})` : ""}
        </span>
      </div>
      <p className="text-[14px] leading-7 text-ink-soft">{meta.detail}</p>

      {guard.status === "unconfigured" && guard.missing.length > 0 && (
        <div className="rounded-xl border border-bronze/40 bg-[#f7efe4] px-3.5 py-3 text-[13.5px] leading-6 text-ink">
          <p className="font-semibold">ينقص الخادم هذه المتغيرات حتى يعمل الإيقاف التلقائي:</p>
          <p className="mt-1 flex flex-wrap gap-1.5" dir="ltr">
            {guard.missing.map((name) => (
              <code key={name} className="rounded bg-white/70 px-2 py-0.5 text-[12.5px]">{name}</code>
            ))}
          </p>
          <p className="mt-1.5 text-ink-soft">
            أضيفي بيانات الدخول الآمن لحساب Google Ads (نفس الحساب صاحب الحملات) في ملف بيئة الخادم ثم أعيدي تشغيل الخادم — لا تُكتب الأسرار هنا في اللوحة.
          </p>
        </div>
      )}

      {guard.paused_campaigns.length > 0 && (
        <ul className="space-y-1.5 text-[14px]">
          {guard.paused_campaigns.map((c) => (
            <li key={c.campaign_id} className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white/60 px-3 py-2">
              <PauseCircleIcon className="size-5 shrink-0 text-danger" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate font-medium text-ink">{c.campaign_name ?? c.campaign_id}</span>
              <span className="text-[12.5px] text-ink-soft" dir="ltr">{c.campaign_id}</span>
              <span className="text-[12.5px] text-ink-soft">أُوقفت: {fmtDate(c.paused_at)}</span>
              {c.last_error && <span className="w-full text-[12.5px] text-danger">{c.last_error}</span>}
            </li>
          ))}
        </ul>
      )}

      {guard.last_error && guard.status !== "unconfigured" && (
        <p role="alert" className="rounded-xl border border-danger/30 bg-[#f9e9e5] px-3.5 py-2.5 text-[13.5px] leading-6 text-danger">
          آخر خطأ من الحارس: {guard.last_error}
        </p>
      )}

      {guard.customer_id && (
        <p className="text-[12.5px] text-ink-soft">حساب Google Ads المرتبط بالحارس: <span dir="ltr" className="font-medium text-ink">{guard.customer_id}</span></p>
      )}
    </div>
  );
}

export function AdsGuardCard({ guard, className = "" }: { guard: AdsGuardStatus | undefined; className?: string }) {
  const meta = guardStatusMeta(guard);
  return (
    <Card
      title="حارس الإعلانات عند انقطاع واتساب"
      subtitle="إذا خرج واتساب من الخدمة أوقف الحارس حملات Google Ads المفعّلة تلقائياً، وعند عودته أعاد فقط ما أوقفه هو."
      icon={<MegaphoneIcon className="size-5" />}
      className={cx("mb-6", className)}
      actions={<Badge tone={meta.tone}>{meta.label}</Badge>}
    >
      <AdsGuardDetails guard={guard} />
    </Card>
  );
}

/** شريط حي أعلى كل صفحات اللوحة: حالة واتساب وأثرها المباشر على الموقع والحملات. */
export function WhatsappLiveStrip({ wa }: { wa: WhatsappStatus | null | undefined }) {
  if (!wa) {
    return (
      <p className="adm-wa-strip adm-wa-strip--neutral" role="status">
        جارٍ التحقق من حالة واتساب…
      </p>
    );
  }
  const connected = wa.connected ?? wa.state === "connected";
  const guard = wa.ads_guard;
  const meta = guardStatusMeta(guard);

  if (connected) {
    return (
      <div className="adm-wa-strip adm-wa-strip--ok" role="status">
        <CheckCircleIcon className="size-5 shrink-0" aria-hidden="true" />
        <p className="min-w-0 flex-1">
          <b>واتساب متصل</b>
          {wa.site?.number ? <> · الرقم ظاهر في الموقع <b dir="ltr">+{wa.site.number}</b></> : null}
          <span className="text-ink-soft"> · أزرار واتساب تعمل · {meta.detail}</span>
          {wa.checked_at ? <span className="block text-[12px] text-ink-soft sm:inline"> · آخر فحص: {fmtDate(wa.checked_at)}</span> : null}
        </p>
        <Link href="/admin/whatsapp" className="adm-wa-strip__link">التفاصيل</Link>
      </div>
    );
  }

  return (
    <div className="adm-wa-strip adm-wa-strip--danger" role="alert">
      <ExclamationTriangleIcon className="size-5 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1">
        <b>واتساب منقطع الآن</b>
        <span className="text-ink-soft">
          {" "}· الرقم مخفي من الموقع · كل أزرار واتساب معطّلة · الحملات: {meta.label}
          {guard?.status === "unconfigured" ? " (الحارس غير مهيّأ — لم يُوقَف شيء)" : ""}
          {guard?.status === "paused" ? ` (${guard.paused_campaigns.length} حملة موقوفة)` : ""}
        </span>
        {wa.checked_at ? <span className="block text-[12px] text-ink-soft sm:inline"> · آخر فحص: {fmtDate(wa.checked_at)}</span> : null}
      </p>
      <Link href="/admin/whatsapp" className="adm-wa-strip__link">إعادة الربط</Link>
    </div>
  );
}
