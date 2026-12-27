import type { ReactNode } from "react";

type Tone = "ivory" | "sand" | "deep" | "paper";

const TONE_BG: Record<Tone, string> = {
  ivory: "bg-ivory",
  sand: "bg-sand",
  deep: "bg-sand-deep",
  paper: "bg-paper",
};

/** إطار قسم موحّد: خلفية بلون التوكن + عرض المحتوى + الخيط الفاصل. */
export function SectionShell({
  id,
  tone = "ivory",
  children,
  className = "",
  withThread = true,
}: {
  id?: string;
  tone?: Tone;
  children: ReactNode;
  className?: string;
  withThread?: boolean;
}) {
  return (
    <section id={id} className={`scroll-mt-20 py-[var(--jw-section-y)] ${TONE_BG[tone]} ${className}`}>
      <div className="jw-shell">
        {withThread && <div className="thread mb-7 md:mb-10" aria-hidden="true" />}
        {children}
      </div>
    </section>
  );
}

/** عنوان قسم بشارة صغيرة + نص توضيحي اختياري. */
export function SectionHeading({
  eyebrow,
  title,
  lead,
  align = "start",
  className = "",
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  align?: "start" | "center";
  className?: string;
}) {
  const alignCls = align === "center" ? "mx-auto text-center items-center" : "";
  return (
    <div className={`flex max-w-2xl flex-col items-start ${alignCls} ${className}`}>
      {eyebrow && <span className="jw-eyebrow mb-3">{eyebrow}</span>}
      <h2 className="display text-[clamp(1.55rem,3.2vw,2.1rem)]">{title}</h2>
      {lead && <p className="mt-3.5 max-w-xl text-[1rem] leading-[1.9] text-ink-soft">{lead}</p>}
    </div>
  );
}

/** فاصل مزخرف قصير على شكل معيّن برونزي. */
export function Ornament({ className = "" }: { className?: string }) {
  return (
    <div className={`jw-ornament ${className}`} aria-hidden="true">
      <span />
    </div>
  );
}
