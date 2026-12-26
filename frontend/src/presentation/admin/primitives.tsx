"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { CheckCircleIcon, ExclamationTriangleIcon, InboxIcon, XMarkIcon } from "@heroicons/react/24/outline";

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
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[var(--jw-z-toast,70)] flex flex-col items-center gap-2 px-4 lg:bottom-6" aria-live="polite">
        {list.map((t) => (
          <div
            key={t.id}
            role="status"
            className={cx(
              "pointer-events-auto flex w-full max-w-md items-start gap-2 rounded-2xl border px-4 py-3 text-[15px] leading-6 shadow-[var(--jw-shadow-lift)]",
              t.kind === "ok" ? "border-calm/30 bg-calm-wash text-calm-deep" : "border-danger/30 bg-[#f6e6e2] text-danger",
            )}
          >
            {t.kind === "ok" ? <CheckCircleIcon className="mt-0.5 size-5 shrink-0" /> : <ExclamationTriangleIcon className="mt-0.5 size-5 shrink-0" />}
            <span className="min-w-0 flex-1">{t.text}</span>
            <button type="button" onClick={() => dismiss(t.id)} aria-label="إغلاق التنبيه" className="grid size-7 shrink-0 place-items-center rounded-lg hover:bg-black/5">
              <XMarkIcon className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ——— ترويسة الصفحة ——— */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-5">
      <div className="min-w-0">
        <h1 className="text-[1.6rem] font-semibold leading-tight tracking-tight text-ink md:text-[1.85rem]">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-3xl text-[15px] leading-7 text-ink-soft">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const CARD_TONES = {
  paper: "bg-white/85",
  sand: "bg-sand/50",
  calm: "bg-calm-wash",
  ink: "bg-ink text-paper",
};

export function Card({
  children, className, pad = true, title, subtitle, icon, actions, tone = "paper",
}: {
  children: React.ReactNode; className?: string; pad?: boolean;
  title?: React.ReactNode; subtitle?: React.ReactNode; icon?: React.ReactNode; actions?: React.ReactNode;
  tone?: keyof typeof CARD_TONES;
}) {
  return (
    <section className={cx("rounded-2xl border border-line shadow-[var(--jw-shadow-soft)]", CARD_TONES[tone], pad && "p-5", className)}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2.5">
            {icon && <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-sand text-bronze-deep" aria-hidden="true">{icon}</span>}
            <div className="min-w-0">
              {title && <h2 className="font-semibold leading-tight text-ink">{title}</h2>}
              {subtitle && <p className="mt-0.5 text-[13px] leading-6 text-ink-soft">{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/** بطاقة مؤشّر: عنوان + قيمة كبيرة + تلميح + دلتا اختيارية. */
export function StatCard({
  label, value, hint, icon, delta, tone = "default",
}: {
  label: string; value: React.ReactNode; hint?: string; icon?: React.ReactNode; delta?: React.ReactNode;
  tone?: "default" | "calm" | "bronze" | "ink";
}) {
  const tones = {
    default: "bg-white/85",
    calm: "bg-calm-wash/70",
    bronze: "bg-[#f7efe4]",
    ink: "bg-ink text-paper",
  };
  return (
    <section className={cx("rounded-2xl border border-line p-4 shadow-[var(--jw-shadow-soft)]", tones[tone])}>
      <div className="flex items-center gap-2">
        {icon && <span className={cx("grid size-8 place-items-center rounded-lg", tone === "ink" ? "bg-white/10 text-paper" : "bg-sand text-bronze-deep")} aria-hidden="true">{icon}</span>}
        <p className={cx("text-[13px] font-medium", tone === "ink" ? "text-paper/75" : "text-ink-soft")}>{label}</p>
      </div>
      <p className="mt-2 text-[1.9rem] font-semibold leading-none tabular-nums">{value}</p>
      {hint && <p className={cx("mt-1 text-[12px]", tone === "ink" ? "text-paper/65" : "text-ink-soft/90")}>{hint}</p>}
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
    primary: "bg-calm text-white hover:bg-calm-deep",
    bronze: "bg-bronze text-white hover:bg-bronze-deep",
    secondary: "border border-line bg-white text-ink hover:bg-sand",
    ghost: "text-ink-soft hover:bg-sand hover:text-ink",
    danger: "border border-danger/30 bg-white text-danger hover:bg-[#f6e6e2]",
  }[variant];
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "min-h-11 px-3.5 text-[14px]" : "min-h-12 px-5 text-[15px]",
        v,
        className,
      )}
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
  neutral: "bg-sand text-ink-soft",
  calm: "bg-calm-wash text-calm-deep",
  bronze: "bg-[#efe3d3] text-bronze-deep",
  danger: "bg-[#f6e6e2] text-danger",
  ink: "bg-ink text-paper",
};
export function Badge({ tone = "neutral", children, className }: { tone?: keyof typeof TONES; children: React.ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-medium", TONES[tone], className)}>
      {children}
    </span>
  );
}

/* ——— الحقول ——— */
export const inputCls =
  "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[15px] text-ink placeholder:text-ink-soft focus:border-bronze focus:outline-none focus:ring-2 focus:ring-bronze/30";

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[15px] font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-[13px] leading-6 text-ink-soft">{hint}</p>}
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
      <span className="grid size-12 place-items-center rounded-full bg-sand text-bronze">
        <InboxIcon className="size-6" aria-hidden="true" />
      </span>
      <h3 className="font-semibold text-ink">{title}</h3>
      {text && <p className="max-w-sm text-[15px] leading-7 text-ink-soft">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center" role="alert">
      <span className="grid size-12 place-items-center rounded-full bg-[#f6e6e2] text-danger">
        <ExclamationTriangleIcon className="size-6" aria-hidden="true" />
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
      className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-6"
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
        className="flex max-h-[92dvh] w-full max-w-xl flex-col rounded-t-3xl bg-paper shadow-2xl outline-none sm:rounded-3xl"
      >
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="grid size-11 place-items-center rounded-lg text-ink-soft hover:bg-sand">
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

/* ——— مفتاح التبديل (هدف لمس 44px) ——— */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-11 w-14 shrink-0 items-center justify-center"
    >
      <span className={cx("relative h-7 w-12 rounded-full transition-colors", checked ? "bg-calm" : "bg-sand-deep")}>
        <span className={cx("absolute top-0.5 size-6 rounded-full bg-white shadow transition-all duration-200", checked ? "right-[1.375rem]" : "right-0.5")} />
      </span>
    </button>
  );
}
