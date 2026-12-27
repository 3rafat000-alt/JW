"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { CheckCircleIcon, ExclamationTriangleIcon, InboxIcon, MagnifyingGlassIcon, XMarkIcon } from "@heroicons/react/24/outline";

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");

/* ——— الإشعارات ——— */
type Toast = { id: number; kind: "ok" | "err"; text: string };
const ToastCtx = createContext<(kind: Toast["kind"], text: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((kind: Toast["kind"], text: string) => {
    const id = Date.now() + Math.random();
    setList((l) => [...l.slice(-3), { id, kind, text }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), kind === "err" ? 7000 : 4200);
  }, []);
  const dismiss = (id: number) => setList((l) => l.filter((t) => t.id !== id));

  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[var(--jw-z-toast,70)] flex flex-col items-center gap-2 px-4 lg:bottom-7" aria-live="polite">
        {list.map((t) => (
          <div
            key={t.id}
            role="status"
            className={cx(
              "pointer-events-auto flex w-full max-w-md items-start gap-2.5 rounded-2xl border px-4 py-3 text-[15px] leading-6 shadow-[var(--adm-shadow-lg)] backdrop-blur",
              t.kind === "ok" ? "border-calm/30 bg-calm-wash/95 text-calm-deep" : "border-danger/30 bg-[#f9e9e5]/95 text-danger",
            )}
          >
            <span className={cx("mt-0.5 grid size-6 shrink-0 place-items-center rounded-full", t.kind === "ok" ? "bg-calm text-white" : "bg-danger text-white")}>
              {t.kind === "ok" ? <CheckCircleIcon className="size-4" aria-hidden="true" /> : <ExclamationTriangleIcon className="size-4" aria-hidden="true" />}
            </span>
            <span className="min-w-0 flex-1">{t.text}</span>
            <button type="button" onClick={() => dismiss(t.id)} aria-label="إغلاق التنبيه" className="grid size-8 shrink-0 place-items-center rounded-lg hover:bg-black/5">
              <XMarkIcon className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ——— ترويسة الصفحة ——— */
export function PageHeader({
  title, subtitle, actions, eyebrow,
}: {
  title: string; subtitle?: string; actions?: React.ReactNode; eyebrow?: string;
}) {
  return (
    <div className="adm-page-head">
      <div className="min-w-0">
        {eyebrow !== "" && (
          <p className="adm-page-eyebrow">
            <span className="inline-block h-px w-6 bg-bronze" aria-hidden="true" />
            {eyebrow ?? "مساحة نهلى"}
          </p>
        )}
        <h1 className="adm-page-title">{title}</h1>
        {subtitle && <p className="adm-page-sub">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* ——— البطاقة ——— */
const CARD_TONES = {
  paper: "",
  sand: "adm-card--sand",
  calm: "adm-card--calm",
  ink: "adm-card--ink",
};

export function Card({
  children, className, pad = true, title, subtitle, icon, actions, tone = "paper",
}: {
  children: React.ReactNode; className?: string; pad?: boolean;
  title?: React.ReactNode; subtitle?: React.ReactNode; icon?: React.ReactNode; actions?: React.ReactNode;
  tone?: keyof typeof CARD_TONES;
}) {
  return (
    <section className={cx("adm-card", CARD_TONES[tone], pad && "adm-card--pad", className)}>
      {(title || actions) && (
        <SectionHeader title={title} subtitle={subtitle} icon={icon} actions={actions} />
      )}
      {children}
    </section>
  );
}

/** حقل بحث موحّد لصفحات الإدارة. */
export function SearchField({
  value, onChange, placeholder, ariaLabel, className,
}: {
  value: string; onChange: (v: string) => void; placeholder: string; ariaLabel: string; className?: string;
}) {
  return (
    <div className={cx("relative", className)}>
      <MagnifyingGlassIcon className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={inputCls + " !ps-10"}
      />
    </div>
  );
}

/** مجموعة أزرار تصفية (واحدة مفعّلة في كل مرة). */
export function Segmented<T extends string>({
  options, value, onChange, ariaLabel,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T; onChange: (v: T) => void; ariaLabel: string;
}) {
  return (
    <div role="group" aria-label={ariaLabel} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            aria-pressed={on}
            className={cx(
              "inline-flex min-h-11 items-center gap-1.5 border px-3.5 text-[13.5px] font-semibold transition-colors",
              on ? "border-[var(--adm-accent)] bg-[var(--adm-accent)] text-white" : "border-line bg-transparent text-ink-soft hover:border-ink hover:text-ink",
            )}
          >
            {o.label}
            {o.count !== undefined && (
              <span className={cx("text-[12px] tabular-nums", on ? "text-white/80" : "text-ink-soft")} dir="ltr">{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ——— بطاقة مؤشّر ——— */
export function StatCard({
  label, value, hint, icon, delta, tone = "default", index,
}: {
  label: string; value: React.ReactNode; hint?: string; icon?: React.ReactNode; delta?: React.ReactNode;
  tone?: "default" | "calm" | "bronze" | "ink"; index?: number;
}) {
  const tones = { default: "", calm: "adm-stat--calm", bronze: "adm-stat--bronze", ink: "adm-stat--ink" };
  const light = tone === "ink";
  return (
    <section className={cx("adm-stat", tones[tone])}>
      <div className="flex items-center gap-2">
        {icon && (
          <span
            className={cx("grid size-8 shrink-0 place-items-center", light ? "bg-white/10 text-paper" : "border border-line bg-transparent text-bronze-deep")}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
        <p className={cx("text-[12.5px] font-semibold", light ? "text-paper/80" : "text-ink-soft")}>{label}</p>
        {index !== undefined && (
          <span aria-hidden="true" className="ms-auto text-[10px] font-bold tracking-[0.18em] text-ink-soft/50 tabular-nums">
            {String(index + 1).padStart(2, "0")}
          </span>
        )}
      </div>
      <p className="adm-stat__value">{value}</p>
      {hint && <p className={cx("mt-1 text-[12px]", light ? "text-paper/65" : "text-ink-soft/90")}>{hint}</p>}
      {delta}
    </section>
  );
}

/* ——— الأزرار ——— */
type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "bronze";
  size?: "sm" | "md";
  loading?: boolean;
};
export function Btn({ variant = "secondary", size = "md", loading, className, children, disabled, ...rest }: BtnProps) {
  const v = {
    primary: "adm-btn--primary",
    bronze: "adm-btn--bronze",
    secondary: "adm-btn--secondary",
    ghost: "adm-btn--ghost",
    danger: "adm-btn--danger",
  }[variant];
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      className={cx("adm-btn", size === "sm" && "adm-btn--sm", v, className)}
    >
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cx("animate-spin", className ?? "size-5")} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/* ——— الشارات ——— */
const TONES = {
  neutral: "adm-badge--neutral",
  calm: "adm-badge--calm",
  success: "adm-badge--success",
  warning: "adm-badge--warning",
  bronze: "adm-badge--bronze",
  danger: "adm-badge--danger",
  error: "adm-badge--error",
  ink: "adm-badge--ink",
};
export function Badge({ tone = "neutral", children, className }: { tone?: keyof typeof TONES; children: React.ReactNode; className?: string }) {
  return <span className={cx("adm-badge", TONES[tone], className)}>{children}</span>;
}

/* ——— حالة موحّدة: أيقونة/نقطة + نص (لا اللون وحده) ——— */
export type StatusKey =
  | "connected" | "disconnected" | "connecting" | "reconnecting" | "failed"
  | "active" | "inactive" | "pending" | "processing" | "unknown"
  | "ok" | "warn" | "error";
const STATUS_MAP: Record<StatusKey, { label: string; tone: "success" | "warning" | "error" | "neutral" }> = {
  connected: { label: "متصل", tone: "success" },
  disconnected: { label: "غير متصل", tone: "error" },
  connecting: { label: "جارٍ الاتصال", tone: "warning" },
  reconnecting: { label: "يعيد الاتصال", tone: "warning" },
  failed: { label: "فشل", tone: "error" },
  active: { label: "نشط", tone: "success" },
  inactive: { label: "غير نشط", tone: "neutral" },
  pending: { label: "بانتظار", tone: "warning" },
  processing: { label: "قيد المعالجة", tone: "warning" },
  unknown: { label: "غير معروف", tone: "neutral" },
  ok: { label: "سليم", tone: "success" },
  warn: { label: "انتباه", tone: "warning" },
  error: { label: "خطأ", tone: "error" },
};
export function StatusBadge({ status, label }: { status: StatusKey; label?: string }) {
  const meta = STATUS_MAP[status] ?? STATUS_MAP.unknown;
  return (
    <span className={cx("adm-status", `adm-status--${meta.tone}`)}>
      <span className="adm-status__dot" aria-hidden="true" />
      {label ?? meta.label}
    </span>
  );
}

/* ——— شريط فلترة موحّد ——— */
export function FilterBar({ children, actions, ariaLabel, className }: { children: React.ReactNode; actions?: React.ReactNode; ariaLabel?: string; className?: string }) {
  return (
    <div role="group" aria-label={ariaLabel} className={cx("adm-filterbar", className)}>
      {children}
      {actions && <div className="flex flex-wrap items-center gap-2 sm:ms-auto">{actions}</div>}
    </div>
  );
}

/* ——— عنوان قسم موحّد ——— */
export function SectionHeader({ title, subtitle, actions, icon }: { title?: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="adm-card-head">
      <div className="flex min-w-0 items-start gap-2.5">
        {icon && <span className="adm-icon-chip" aria-hidden="true">{icon}</span>}
        <div className="min-w-0">
          {title && <h2 className="adm-card-title">{title}</h2>}
          {subtitle && <p className="adm-card-sub">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* ——— الحقول ——— */
export const inputCls = "adm-input";

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[14px] font-semibold text-ink">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-[12.5px] leading-6 text-ink-soft">{hint}</p>}
    </div>
  );
}

/* ——— حالات ——— */
export function LoadingBlock({ label = "جارٍ التحميل…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-ink-soft" role="status">
      <Spinner />
      {label}
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-sand text-bronze" aria-hidden="true">
        <InboxIcon className="size-7" />
      </span>
      <h3 className="font-semibold text-ink">{title}</h3>
      {text && <p className="max-w-sm text-[14.5px] leading-7 text-ink-soft">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center" role="alert">
      <span className="grid size-14 place-items-center rounded-2xl bg-[#f7e3df] text-danger" aria-hidden="true">
        <ExclamationTriangleIcon className="size-7" />
      </span>
      <p className="max-w-md text-[15px] leading-7 text-ink">{message}</p>
      {onRetry && (
        <Btn onClick={onRetry} size="sm">
          إعادة المحاولة
        </Btn>
      )}
    </div>
  );
}

/** شارة صغيرة تظهر حين فشل تحديث دوري بعد عرض بيانات سابقة. */
export function StaleNotice({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="status" className="mb-3 rounded-xl border border-bronze/40 bg-[#f7efe4] px-4 py-2 text-[13px] text-ink">
      آخر تحديث لم يكتمل ({message}) — البيانات المعروضة قد تكون قديمة.
    </p>
  );
}

/* ——— نافذة منبثقة ——— */
export function Dialog({
  open, onClose, title, children, footer,
}: {
  open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    ref.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/65 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="adm-rise flex max-h-[92dvh] w-full max-w-xl flex-col rounded-t-3xl border border-line bg-paper shadow-[var(--adm-shadow-lg)] outline-none sm:rounded-3xl"
      >
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="grid size-11 place-items-center rounded-xl text-ink-soft hover:bg-sand">
            <XMarkIcon className="size-5" />
          </button>
        </header>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
        {footer && <footer className="flex justify-end gap-2 border-t border-line px-5 py-4">{footer}</footer>}
      </div>
    </div>
  );
}

/** نافذة تأكيد جاهزة للإجراءات الخطرة (حذف، فصل واتساب، خروج…). */
export function ConfirmDialog({
  open, onClose, onConfirm, title, children, confirmLabel = "تأكيد", danger = false, loading = false,
}: {
  open: boolean; onClose: () => void; onConfirm: () => void;
  title: string; children: React.ReactNode; confirmLabel?: string; danger?: boolean; loading?: boolean;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Btn onClick={onClose} disabled={loading}>إلغاء</Btn>
          <Btn variant={danger ? "danger" : "primary"} loading={loading} onClick={onConfirm}>{confirmLabel}</Btn>
        </>
      }
    >
      <div className="text-[15px] leading-7 text-ink">{children}</div>
    </Dialog>
  );
}

/* ——— مستوى الإبداع في ردود المساعدة (بدل شريط الحرارة) ——— */
export const TEMPERATURE_PRESETS: { value: number; label: string; hint: string }[] = [
  { value: 0.3, label: "هادئة", hint: "ردود قصيرة ومحافظة" },
  { value: 0.7, label: "متوازنة", hint: "طبيعية ودافئة" },
  { value: 1.0, label: "مرنة", hint: "أقرب لأسلوب SubQ Savant (الافتراضي)" },
];

export function TemperaturePicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const nearest = TEMPERATURE_PRESETS.reduce((best, p) => (Math.abs(p.value - value) < Math.abs(best.value - value) ? p : best), TEMPERATURE_PRESETS[1]);
  return (
    <div>
      <div role="group" aria-label="درجة الإبداع في الرد" className="grid grid-cols-3 gap-2">
        {TEMPERATURE_PRESETS.map((p) => {
          const on = nearest.value === p.value;
          return (
            <button
              key={p.value}
              type="button"
              onClick={() => onChange(p.value)}
              aria-pressed={on}
              className={cx(
                "flex min-h-[3.25rem] flex-col items-center justify-center border px-2 text-center transition-colors",
                on
                  ? "border-[var(--adm-accent)] bg-[var(--adm-accent)] text-white"
                  : "border-line bg-transparent text-ink hover:border-ink",
              )}
            >
              <span className="text-[13.5px] font-semibold">{p.label}</span>
              <span className={cx("mt-0.5 text-[11px]", on ? "text-white/80" : "text-ink-soft")} dir="ltr">{p.value.toFixed(1)}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[12.5px] leading-6 text-ink-soft">
        المختار: <b className="text-ink">{nearest.label}</b> — {nearest.hint}. القيمة الحالية <b dir="ltr">{value.toFixed(1)}</b>؛ SubQ Savant يثبّت الحرارة على 1 تلقائياً.
      </p>
    </div>
  );
}

/* ——— مفتاح التبديل (هدف لمس 44px) ——— */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-11 w-14 shrink-0 items-center justify-center rounded-full"
    >
      <span className={cx("relative h-7 w-12 rounded-full transition-colors", checked ? "bg-calm" : "bg-sand-deep")}>
        <span className={cx("absolute top-0.5 size-6 rounded-full bg-white shadow transition-all duration-200", checked ? "right-[1.375rem]" : "right-0.5")} />
      </span>
    </button>
  );
}
