"use client";

import { ChatBubbleLeftRightIcon, DevicePhoneMobileIcon, EyeIcon } from "@heroicons/react/24/outline";
import type { Stats } from "@/domain/admin/types";
import { num } from "@/domain/admin/labels";
import { cx } from "@/presentation/admin/primitives";
import type { StageFilter } from "./helpers";

const STAGES = [
  { key: "visits", label: "الزيارات", hint: "جلسات الموقع", Icon: EyeIcon },
  { key: "chats", label: "المحادثات", hint: "كتبت للمساعدة", Icon: ChatBubbleLeftRightIcon },
  { key: "whatsapp", label: "واتساب", hint: "جاهزة / حوّلت للشيخة", Icon: DevicePhoneMobileIcon },
] as const;

const valueOf = (t: Stats["totals"], key: (typeof STAGES)[number]["key"]) =>
  key === "visits" ? t.sessions : key === "chats" ? t.conversations : t.handoffs;

/** قمع التحويل التفاعلي: ✦ الضغط على أي مرحلة يفلتر النشاط والزوار تحته فوراً ✦ */
export default function Funnel({
  totals, stage, onStage,
}: {
  totals: Stats["totals"];
  stage: StageFilter;
  onStage: (s: StageFilter) => void;
}) {
  return (
    <div>
      <ol className="grid gap-3 md:grid-cols-3">
        {STAGES.map((s, i) => {
          const value = valueOf(totals, s.key);
          const prev = i > 0 ? valueOf(totals, STAGES[i - 1].key) : null;
          const pctPrev = prev && prev > 0 ? Math.round((value / prev) * 100) : null;
          const pctTotal = totals.sessions > 0 ? Math.round((value / totals.sessions) * 100) : 0;
          const active = stage === s.key;
          const width = Math.max(3, Math.min(100, pctTotal));
          return (
            <li key={s.key} className="min-w-0">
              <button
                type="button"
                onClick={() => onStage(active ? "all" : s.key)}
                aria-pressed={active}
                title={active ? "اضغطي لإلغاء الفلترة" : `فلترة النشاط والزوار بمرحلة «${s.label}»`}
                className={cx(
                  "adm-funnel__stage flex h-full w-full flex-col border p-4 text-start transition-colors",
                  active
                    ? "border-[var(--adm-accent)] bg-[var(--adm-accent-wash)] text-ink"
                    : "border-line bg-transparent text-ink hover:border-ink",
                )}
              >
                <span className="flex items-center gap-2">
                  <span className={cx("text-[11px] font-bold tabular-nums", active ? "text-[#e36a7e]" : "text-ink-soft")}>0{i + 1}</span>
                  <s.Icon className="size-5 shrink-0" aria-hidden="true" />
                  <span className="font-bold">{s.label}</span>
                  {active && <span className="ms-auto text-[11px] font-semibold text-[#e36a7e]">مُفعّل · إلغاء</span>}
                </span>
                <span className="mt-3 text-[2rem] font-bold leading-none tabular-nums">{num(value)}</span>
                <span className="mt-1 text-[12px] text-ink-soft">{s.hint}</span>
                <span className="mt-3 block text-[11.5px] text-ink-soft">
                  {i === 0
                    ? "أساس القمع"
                    : pctPrev !== null
                      ? `${pctPrev}% من ${STAGES[i - 1].label} · ${pctTotal}% من الزيارات`
                      : "—"}
                </span>
                <span className="mt-3 block h-1.5 w-full bg-[var(--adm-surface-2)]" aria-hidden="true">
                  <span className="block h-full bg-[var(--adm-accent)]" style={{ width: `${width}%` }} />
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-[12.5px] leading-6 text-ink-soft" aria-live="polite">
        {stage === "all"
          ? "اضغطي على أي مرحلة (الزيارات · المحادثات · واتساب) لفلترة جدول النشاط والزوار أسفل الصفحة فوراً."
          : `الفلترة الحالية: مرحلة «${STAGES.find((s) => s.key === stage)?.label}» — النشاط والزوار والجدول أسفله مفلترة بها. اضغطي مرة أخرى لإلغائها.`}
      </p>
    </div>
  );
}
