"use client";

import Link from "next/link";
import { ArrowPathIcon, CheckCircleIcon, ExclamationTriangleIcon, HeartIcon, XCircleIcon } from "@heroicons/react/24/outline";
import type { HealthReport } from "@/domain/admin/types";
import { fmtDate } from "@/domain/admin/labels";
import { get } from "@/infrastructure/admin/AdminHttpClient";
import { useResource } from "@/application/admin/useResource";
import { Btn, Card, ErrorState, LoadingBlock, StatusBadge, cx, type StatusKey } from "@/presentation/admin/primitives";

const LINK: Record<string, string> = { sheets: "/admin/conversions", llm: "/admin/assistant", whatsapp: "/admin/whatsapp", learning: "/admin/learning" };
const ICON = { ok: CheckCircleIcon, warn: ExclamationTriangleIcon, fail: XCircleIcon };
const TONE = { ok: "text-[var(--adm-success)]", warn: "text-[var(--adm-warning)]", fail: "text-[var(--adm-danger)]" };
const WORD = { ok: "سليم", warn: "انتباه", fail: "يحتاج إصلاحاً" };
const STATUS: Record<HealthReport["checks"][number]["status"], StatusKey> = { ok: "ok", warn: "warn", fail: "error" };

/** صحة النظام بلغة المالكة: كل بند بحالة وسبب وما يلزم، تتحدّث تلقائياً. الحالة بالأيقونة والكلمة معاً لا باللون وحده. */
export default function HealthCard() {
  const { data, error, loading, refresh, reload } = useResource(() => get<HealthReport>("/admin/health"), [], 120000);
  if (loading && !data) {
    return (
      <Card className="mb-6">
        <LoadingBlock label="يفحص صحة النظام…" />
      </Card>
    );
  }
  if (error && !data) {
    return (
      <Card className="mb-6">
        <ErrorState message={`تعذّر فحص صحة النظام: ${error}`} onRetry={reload} />
      </Card>
    );
  }
  if (!data) return null;

  const bad = data.checks.filter((c) => c.status !== "ok");
  return (
    <Card
      className="mb-6"
      tone="calm"
      icon={<HeartIcon className="size-5" />}
      title="صحة النظام"
      subtitle={
        <span className={cx("font-medium", TONE[data.status])}>
          {data.status === "ok" ? "كل شيء يعمل تلقائياً" : `${bad.length} ${bad.length === 1 ? "بند يحتاج" : "بنود تحتاج"} انتباهكِ`} · آخر فحص {fmtDate(data.checked_at)}
        </span>
      }
      actions={
        <Btn variant="ghost" size="sm" onClick={() => refresh()}>
          <ArrowPathIcon className="size-4" />فحص الآن
        </Btn>
      }
    >
      <ul className="divide-y divide-line/70">
        {data.checks.map((c) => {
          const Icon = ICON[c.status];
          const to = LINK[c.key];
          return (
            <li key={c.key} className="flex items-start gap-3 py-3">
              <span className={cx("mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-white ring-1 ring-line/70", TONE[c.status])}>
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-[14.5px] font-semibold text-ink">
                  {c.label}
                  <StatusBadge status={STATUS[c.status]} label={WORD[c.status]} />
                </p>
                <p className="mt-0.5 text-[13.5px] leading-6 text-ink-soft">{c.detail}</p>
              </div>
              {c.status !== "ok" && to && (
                <Link href={to} className="shrink-0 self-center rounded-xl px-3 py-2 text-[13.5px] font-semibold text-calm-deep transition-colors hover:bg-sand">
                  افتحي
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
