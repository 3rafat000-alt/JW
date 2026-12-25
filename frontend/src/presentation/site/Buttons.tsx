"use client";

import { ChatBubbleLeftEllipsisIcon } from "@heroicons/react/24/outline";
import { attributionTracker } from "@/infrastructure/container";
import { useSite } from "@/presentation/site/SiteProvider";

export function WhatsAppIcon({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.95L2 22l5.2-1.5A9.94 9.94 0 1 0 12.04 2Zm0 18.1a8.1 8.1 0 0 1-4.13-1.13l-.3-.18-3.08.89.9-3-.2-.31a8.1 8.1 0 1 1 6.8 3.73Zm4.45-6.06c-.24-.12-1.44-.71-1.66-.79-.22-.08-.38-.12-.54.12-.16.24-.62.79-.76.95-.14.16-.28.18-.52.06a6.6 6.6 0 0 1-1.95-1.2 7.3 7.3 0 0 1-1.35-1.68c-.14-.24 0-.37.1-.49.1-.1.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.46-.4-.4-.54-.4h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.7 2.6 4.1 3.64.58.25 1.03.4 1.38.5.58.18 1.1.16 1.52.1.46-.07 1.44-.59 1.64-1.16.2-.57.2-1.06.14-1.16-.06-.1-.22-.16-.46-.28Z" />
    </svg>
  );
}

const BASE =
  "inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-2xl px-6 text-[1.05rem] font-semibold transition-all duration-300 ease-[var(--jw-ease-out)] active:translate-y-px";

export function WhatsAppButton({
  label,
  source,
  variant = "solid",
  className = "",
}: {
  label: string;
  source: string;
  variant?: "solid" | "light" | "dark";
  className?: string;
}) {
  const { waUrl } = useSite();
  const url = waUrl();
  const style =
    variant === "solid"
      ? "bg-calm text-white shadow-[var(--jw-shadow-soft)] hover:-translate-y-0.5 hover:bg-calm-deep hover:shadow-[var(--jw-shadow-lift)]"
      : variant === "dark"
        ? "border border-paper/30 bg-paper/5 text-paper hover:border-gold/70 hover:bg-paper/10"
        : "border border-line bg-paper text-calm-deep hover:border-bronze/60 hover:bg-calm-wash";
  return (
    <a
      href={url ?? "#"}
      target="_blank"
      rel="noopener noreferrer"
      aria-disabled={!url}
      onClick={(e) => {
        if (!url) {
          e.preventDefault();
          return;
        }
        attributionTracker.track("whatsapp_click", { source });
      }}
      className={`${BASE} ${style} ${!url ? "opacity-60" : ""} ${className}`}
    >
      <WhatsAppIcon />
      {label}
    </a>
  );
}

export function ChatButton({
  label,
  source,
  variant = "outline",
  className = "",
  topic,
}: {
  label: string;
  source: string;
  variant?: "outline" | "light";
  className?: string;
  topic?: string;
}) {
  const { openChat } = useSite();
  const style =
    variant === "outline"
      ? "border border-ink/20 text-ink hover:border-bronze/60 hover:bg-sand"
      : "border border-paper/40 text-paper hover:bg-paper/10";
  return (
    <button
      type="button"
      onClick={() => openChat(source, topic ? { topic } : undefined)}
      className={`${BASE} ${style} ${className}`}
    >
      <ChatBubbleLeftEllipsisIcon className="size-6" aria-hidden="true" />
      {label}
    </button>
  );
}

/** الرقم ظاهراً كنص (يبحث كثيرون عن «رقم»): ضغطة تفتح واتساب وتُحتسب نقرة واتساب. */
export function WhatsAppNumberLine({ source, className = "" }: { source: string; className?: string }) {
  const { waUrl, waDisplay } = useSite();
  const url = waUrl();
  if (!waDisplay || !url) return null;
  return (
    <p className={`text-[0.98rem] text-ink-soft ${className}`}>
      واتساب مباشر:{" "}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        dir="ltr"
        onClick={() => attributionTracker.track("whatsapp_click", { source })}
        className="inline-flex min-h-11 items-center px-1.5 font-semibold text-calm-deep underline decoration-bronze/60 underline-offset-4 transition-colors hover:text-calm"
      >
        {waDisplay}
      </a>
    </p>
  );
}
