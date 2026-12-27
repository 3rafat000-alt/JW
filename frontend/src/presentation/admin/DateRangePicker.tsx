"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDaysIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { PRESETS, Range, fmtDay, fmtRange, iso, labelOf, parse, preset, previous } from "@/domain/admin/dateRange";
import { useDateRange } from "@/presentation/admin/date-range";
import { Btn, Switch, cx } from "@/presentation/admin/primitives";

const monthFmt = new Intl.DateTimeFormat("ar-u-nu-latn", { month: "long", year: "numeric" });
/** رؤوس الأيام مبدوءة بالسبت (نفس ترتيب Google Ads العربي). */
const WEEKDAYS = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat("ar", { weekday: "short" }).format(new Date(2026, 0, 3 + i)));

function Calendar({
  draft, anchor, setDraft, setAnchor,
}: {
  draft: { from: string; to: string };
  anchor: boolean; // true = اختيرت البداية وننتظر النهاية
  setDraft: (d: { from: string; to: string }) => void;
  setAnchor: (a: boolean) => void;
}) {
  const today = useMemo(() => iso(new Date()), []);
  const [month, setMonth] = useState(() => {
    const d = parse(draft.to);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [hover, setHover] = useState<string | null>(null);

  const offset = (month.getDay() + 1) % 7; // السبت = 0
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array(offset).fill(null),
    ...Array.from({ length: count }, (_, i) => iso(new Date(month.getFullYear(), month.getMonth(), i + 1))),
  ];

  const lo = anchor && hover ? (hover < draft.from ? hover : draft.from) : draft.from;
  const hi = anchor && hover ? (hover < draft.from ? draft.from : hover) : draft.to;

  function pick(day: string) {
    if (!anchor) {
      setDraft({ from: day, to: day });
      setAnchor(true);
      return;
    }
    setDraft(day < draft.from ? { from: day, to: draft.from } : { from: draft.from, to: day });
    setAnchor(false);
  }
  const canNext = iso(new Date(month.getFullYear(), month.getMonth() + 1, 1)) <= today;

  return (
    <div className="w-full sm:w-[19rem]">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="الشهر السابق" className="grid size-11 place-items-center rounded-lg hover:bg-sand">
          <ChevronRightIcon className="size-5" />
        </button>
        <p className="font-semibold" aria-live="polite">{monthFmt.format(month)}</p>
        <button type="button" disabled={!canNext} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="الشهر التالي" className="grid size-11 place-items-center rounded-lg hover:bg-sand disabled:opacity-30">
          <ChevronLeftIcon className="size-5" />
        </button>
      </div>
      <div className="grid grid-cols-7 text-center text-[12px] text-ink-soft">
        {WEEKDAYS.map((w, i) => (
          <span key={i} className="py-1">{w}</span>
        ))}
      </div>
      <div className="grid grid-cols-7" onMouseLeave={() => setHover(null)}>
        {cells.map((day, i) => {
          if (!day) return <span key={`e${i}`} />;
          const future = day > today;
          const isEdge = day === lo || day === hi;
          const inRange = day > lo && day < hi;
          return (
            <button
              key={day}
              type="button"
              disabled={future}
              onClick={() => pick(day)}
              onMouseEnter={() => setHover(day)}
              onFocus={() => setHover(day)}
              aria-label={fmtDay(day)}
              aria-pressed={isEdge}
              className={cx(
                "relative h-10 text-[14px] tabular-nums transition-colors",
                future && "text-ink-soft/40",
                inRange && "bg-[var(--adm-accent-wash)]",
                isEdge && "z-10 rounded-full bg-[var(--adm-accent)] font-semibold text-white",
                !isEdge && !future && "hover:rounded-full hover:bg-sand",
                day === today && !isEdge && "font-bold text-[var(--adm-accent-deep)] underline underline-offset-4",
              )}
            >
              {Number(day.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** منتقي الفترة في الشريط العلوي على نمط Google Ads: قوائم جاهزة + تقويم + مقارنة بالفترة السابقة. */
export default function DateRangePicker() {
  const { range, setRange } = useDateRange();
  const [open, setOpen] = useState(false);
  const [draft, setDraftState] = useState<Range>(range);
  const [anchor, setAnchor] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  function show() {
    setDraftState(range);
    setAnchor(false);
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  const prev = draft.compare ? previous(draft) : null;
  const apply = (r: Range) => {
    setRange(r);
    setOpen(false);
  };

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : show())}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-3 text-start transition-colors hover:bg-sand"
      >
        <CalendarDaysIcon className="size-5 shrink-0 text-bronze" aria-hidden="true" />
        <span className="flex flex-col leading-tight">
          <span className="text-[12px] text-ink-soft">{labelOf(range)}{range.compare && " · مع مقارنة"}</span>
          <span className="hidden text-[14px] font-medium tabular-nums sm:block">{fmtRange(range)}</span>
        </span>
        <ChevronDownIcon className="size-4 shrink-0 text-ink-soft" aria-hidden="true" />
      </button>

      {open && (
        <div role="dialog" aria-label="اختيار الفترة" className="fixed inset-x-3 top-[4.25rem] z-50 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-2xl border border-line bg-paper shadow-xl shadow-ink/15 sm:inset-x-auto sm:end-6 sm:w-[40rem] lg:end-10">
          <div className="flex flex-col sm:flex-row">
            <ul className="shrink-0 border-b border-line p-2 sm:w-56 sm:border-b-0 sm:border-e" role="listbox" aria-label="فترات جاهزة">
              {PRESETS.map((p) => {
                const active = draft.key === p.key;
                return (
                  <li key={p.key} role="option" aria-selected={active}>
                    <button
                      type="button"
                      onClick={() => apply(preset(p.key, draft.compare))}
                      className={cx("flex min-h-11 w-full items-center rounded-lg px-3 text-[14px] transition-colors", active ? "bg-[var(--adm-accent-wash)] font-semibold text-[var(--adm-accent-deep)]" : "hover:bg-sand")}
                    >
                      {p.label}
                    </button>
                  </li>
                );
              })}
              <li role="option" aria-selected={draft.key === "custom"}>
                <span className={cx("flex min-h-11 items-center rounded-lg px-3 text-[14px]", draft.key === "custom" ? "bg-[var(--adm-accent-wash)] font-semibold text-[var(--adm-accent-deep)]" : "text-ink-soft")}>
                  نطاق مخصص (من التقويم)
                </span>
              </li>
            </ul>

            <div className="min-w-0 flex-1 p-4">
              <div className="mb-3 grid grid-cols-2 gap-3 text-[13px]">
                <div className="rounded-lg border border-line px-3 py-1.5">
                  <p className="text-[11px] text-ink-soft">تاريخ البدء</p>
                  <p className="font-medium tabular-nums">{fmtDay(draft.from)}</p>
                </div>
                <div className="rounded-lg border border-line px-3 py-1.5">
                  <p className="text-[11px] text-ink-soft">تاريخ الانتهاء</p>
                  <p className="font-medium tabular-nums">{anchor ? "اختاري اليوم الأخير" : fmtDay(draft.to)}</p>
                </div>
              </div>
              <Calendar draft={draft} anchor={anchor} setAnchor={setAnchor} setDraft={(d) => setDraftState({ ...draft, ...d, key: "custom", fromAt: undefined, toAt: undefined })} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3">
            <label className="flex min-h-11 items-center gap-3 text-[14px]">
              <Switch
                checked={draft.compare}
                onChange={(v) => {
                  setDraftState({ ...draft, compare: v });
                  if (draft.key !== "custom") setRange({ ...range, compare: v });
                }}
                label="مقارنة بالفترة السابقة"
              />
              <span>
                مقارنة بالفترة السابقة
                {prev && <span className="block text-[12px] tabular-nums text-ink-soft">{fmtRange(prev)}</span>}
              </span>
            </label>
            <div className="ms-auto flex gap-2">
              <Btn variant="ghost" onClick={() => setOpen(false)}>إلغاء</Btn>
              <Btn variant="primary" disabled={anchor} onClick={() => apply({ ...draft, key: draft.key, to: draft.to >= draft.from ? draft.to : draft.from })}>
                تطبيق
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
