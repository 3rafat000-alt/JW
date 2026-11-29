"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { CheckCircleIcon, ExclamationTriangleIcon, InboxIcon, XMarkIcon } from "@heroicons/react/24/outline";

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");

/* ——— useLoad: تحميل بيانات مع حالات (تحميل صامت دوري اختياري) ——— */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = [], every?: number) {
  const depKey = JSON.stringify(deps);
  const [version, setVersion] = useState(0);
  const [tick, setTick] = useState(0);
  const [st, setSt] = useState<{ key: string; data: T | null; error: string | null }>({ key: "", data: null, error: null });
  const fnRef = useRef(fn);
  useEffect(() => { fnRef.current = fn; });
  const key = `${depKey}|${version}`;

  useEffect(() => {
    let live = true;
    fnRef.current().then(
      (data) => { if (live) setSt({ key, data, error: null }); },
      (e) => {
        if (!live) return;
        const msg = e instanceof Error ? e.message : "حدث خطأ";
        // فشل تحديث صامت لا يُسقط ما هو معروض
        setSt((s) => (s.data && s.key === key ? s : { key, data: s.data, error: msg }));
      },
    );
    return () => { live = false; };
  }, [key, tick]);

  useEffect(() => {
    if (!every) return;
    const t = setInterval(() => { if (!document.hidden) setTick((x) => x + 1); }, every);
    return () => clearInterval(t);
  }, [every]);

  const setData = useCallback((d: T | ((prev: T | null) => T)) =>
    setSt((s) => ({ ...s, data: typeof d === "function" ? (d as (p: T | null) => T)(s.data) : d })), []);

  return {
    data: st.data, error: st.error, loading: st.key !== key, setData,
    reload: () => setVersion((v) => v + 1),
    refresh: async () => setTick((x) => x + 1),
  };
}

/* ——— إشعارات ——— */
type Toast = { id: number; kind: "ok" | "err"; text: string };
const ToastCtx = createContext<(kind: Toast["kind"], text: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((kind: Toast["kind"], text: string) => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, kind, text }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex flex-col items-center gap-2 px-4 lg:bottom-6" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} role="status" className={cx("pointer-events-auto flex max-w-md items-center gap-2 rounded-xl border px-4 py-3 text-[15px] shadow-lg",
            t.kind === "ok" ? "border-calm/30 bg-calm-wash text-calm-deep" : "border-danger/30 bg-[#f6e6e2] text-danger")}>
            {t.kind === "ok" ? <CheckCircleIcon className="size-5 shrink-0" /> : <ExclamationTriangleIcon className="size-5 shrink-0" />}
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ——— عناصر أساسية ——— */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-5">
      <div>
        <h1 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-[15px] text-ink-soft">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className, pad = true }: { children: React.ReactNode; className?: string; pad?: boolean }) {
  return <section className={cx("rounded-2xl border border-line bg-white/70", pad && "p-5", className)}>{children}</section>;
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "bronze"; size?: "sm" | "md"; loading?: boolean;
};
export function Btn({ variant = "secondary", size = "md", loading, className, children, disabled, ...r }: BtnProps) {
  const v = {
    primary: "bg-calm text-white hover:bg-calm-deep",
    bronze: "bg-bronze text-white hover:bg-bronze-deep",
    secondary: "border border-line bg-white text-ink hover:bg-sand",
    ghost: "text-ink-soft hover:bg-sand",
    danger: "border border-danger/30 bg-white text-danger hover:bg-[#f6e6e2]",
  }[variant];
  return (
    <button {...r} disabled={disabled || loading}
      className={cx("inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "h-9 px-3 text-sm" : "h-11 px-4 text-[15px]", v, className)}>
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cx("animate-spin", className ?? "size-5")} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

const tones = {
  neutral: "bg-sand text-ink-soft", calm: "bg-calm-wash text-calm-deep", bronze: "bg-[#efe3d3] text-bronze-deep",
  danger: "bg-[#f6e6e2] text-danger", ink: "bg-ink text-paper",
};
export function Badge({ tone = "neutral", children, className }: { tone?: keyof typeof tones; children: React.ReactNode; className?: string }) {
  return <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", tones[tone], className)}>{children}</span>;
}

export const inputCls =
  "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[15px] text-ink placeholder:text-ink-soft/60 focus:border-bronze focus:outline-none focus:ring-2 focus:ring-bronze/30";

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[15px] font-medium text-ink">{label}</label>
      {children}
      {hint && <p className="mt-1.5 text-[13px] leading-6 text-ink-soft">{hint}</p>}
    </div>
  );
}

export function LoadingBlock({ label = "جارٍ التحميل…" }: { label?: string }) {
  return <div className="flex items-center justify-center gap-3 py-16 text-ink-soft" role="status"><Spinner />{label}</div>;
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-sand text-bronze"><InboxIcon className="size-6" /></span>
      <h3 className="font-semibold text-ink">{title}</h3>
      {text && <p className="max-w-sm text-[15px] text-ink-soft">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center" role="alert">
      <span className="grid size-12 place-items-center rounded-full bg-[#f6e6e2] text-danger"><ExclamationTriangleIcon className="size-6" /></span>
      <p className="max-w-md text-[15px] text-ink">{message}</p>
      {onRetry && <Btn onClick={onRetry} size="sm">إعادة المحاولة</Btn>}
    </div>
  );
}

/* ——— نافذة منبثقة ——— */
export function Dialog({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className="flex max-h-[92dvh] w-full max-w-xl flex-col rounded-t-3xl bg-paper shadow-2xl sm:rounded-3xl">
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="إغلاق" className="grid size-9 place-items-center rounded-lg text-ink-soft hover:bg-sand"><XMarkIcon className="size-5" /></button>
        </header>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
        {footer && <footer className="flex justify-end gap-2 border-t border-line px-5 py-4">{footer}</footer>}
      </div>
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cx("relative h-7 w-12 shrink-0 rounded-full transition-colors", checked ? "bg-calm" : "bg-sand-deep")}>
      <span className={cx("absolute top-0.5 size-6 rounded-full bg-white shadow transition-all", checked ? "right-[1.375rem]" : "right-0.5")} />
    </button>
  );
}
