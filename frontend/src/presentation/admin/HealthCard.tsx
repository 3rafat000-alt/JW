"use client";

import Link from "next/link";
import { ArrowPathIcon, CheckCircleIcon, ExclamationTriangleIcon, XCircleIcon } from "@heroicons/react/24/outline";
import type { HealthReport } from "@/domain/admin/types";
import { fmtDate } from "@/domain/admin/labels";
import { get } from "@/infrastructure/admin/AdminHttpClient";
import { useResource } from "@/application/admin/useResource";
import { Btn, Card, ErrorState, LoadingBlock, cx } from "@/presentation/admin/primitives";

const LINK: Record<string, string> = { sheets: "/admin/conversions", llm: "/admin/assistant", whatsapp: "/admin/whatsapp", learning: "/admin/learning" };
const ICON = { ok: CheckCircleIcon, warn: ExclamationTriangleIcon, fail: XCircleIcon };
const TONE = { ok: "text-calm", warn: "text-bronze-deep", fail: "text-danger" };
const WORD = { ok: "سليم", warn: "انتباه", fail: "يحتاج إصلاحاً" };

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
    <Card className="mb-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-semibold">صحة النظام</h2>
        <span className={cx("flex items-center gap-1.5 text-[14px] font-medium", TONE[data.status])}>
          {data.status === "ok" ? "كل شيء يعمل تلقائياً" : `${bad.length} ${bad.length === 1 ? "بند يحتاج" : "بنود تحتاج"} انتباهكِ`}
        </span>
        <span className="text-[13px] text-ink-soft">آخر فحص {fmtDate(data.checked_at)}</span>
        <Btn variant="ghost" size="sm" className="ms-auto" onClick={() => refresh()}>
          <ArrowPathIcon className="size-4" />فحص الآن
        </Btn>
      </div>
      <ul className="mt-3 divide-y divide-line/70">
        {data.checks.map((c) => {
          const Icon = ICON[c.status];
          const to = LINK[c.key];
          return (
            <li key={c.key} className="flex items-start gap-3 py-2.5">
              <Icon className={cx("mt-0.5 size-5 shrink-0", TONE[c.status])} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-medium">
                  {c.label} <span className={cx("text-[13px] font-semibold", TONE[c.status])}>· {WORD[c.status]}</span>
                </p>
                <p className="text-[14px] leading-6 text-ink-soft">{c.detail}</p>
              </div>
              {c.status !== "ok" && to && (
                <Link href={to} className="shrink-0 self-center rounded-lg px-3 py-2 text-[14px] font-medium text-calm-deep hover:bg-sand">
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
