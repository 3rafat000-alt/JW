"use client";

import { CalendarDaysIcon } from "@heroicons/react/24/outline";
import { PRESETS, QUICK_KEYS, fmtRange, labelOf, preset } from "@/domain/admin/dateRange";
import { useDateRange } from "@/presentation/admin/date-range";
import { cx } from "@/presentation/admin/primitives";

/** شريط اختيار الفترة السريع أعلى محتوى الصفحات البيانية: آخر ساعة · آخر 12 ساعة · اليوم · أمس · 7 أيام · 30 يوماً. */
export default function DatePresetBar() {
  const { range, setRange } = useDateRange();
  const options = QUICK_KEYS.map((k) => PRESETS.find((p) => p.key === k)!).filter(Boolean);

  return (
    <div className="adm-presetbar mb-5 flex flex-wrap items-center gap-2 border-b border-line pb-4" role="group" aria-label="اختيار الفترة الزمنية">
      <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-soft">
        <CalendarDaysIcon className="size-4" aria-hidden="true" />
        الفترة:
      </span>
      {options.map((p) => {
        const on = range.key === p.key;
        return (
          <button
            key={p.key}
            type="button"
            onClick={() => setRange(preset(p.key, range.compare))}
            aria-pressed={on}
            className={cx(
              "min-h-9 border px-3 text-[12.5px] font-semibold transition-colors",
              on
                ? "border-[var(--adm-accent)] bg-[var(--adm-accent)] text-white"
                : "border-line bg-transparent text-ink-soft hover:border-ink hover:text-ink",
            )}
          >
            {p.label}
          </button>
        );
      })}
      <span className="ms-auto text-[12px] text-ink-soft" aria-live="polite">
        {labelOf(range)} · {fmtRange(range)}
      </span>
    </div>
  );
}
