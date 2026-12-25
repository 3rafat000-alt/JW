"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { ChatBubbleLeftEllipsisIcon } from "@heroicons/react/24/outline";

// نافذة المحادثة (حالة + استدعاءات API) خارج الحزمة الأولى: تُحمَّل عند أول فتح،
// وتُجلب مسبقاً وقت الخمول حتى لا تشعر الزائرة بتأخير عند الضغط.
const loadPanel = () => import("@/presentation/chat/ChatPanel");
const ChatPanel = dynamic(loadPanel, { ssr: false });

export default function ChatWidget({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [mounted, setMounted] = useState(false);
  if (open && !mounted) setMounted(true);

  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const run = () => {
      void loadPanel();
    };
    if (w.requestIdleCallback) w.requestIdleCallback(run, { timeout: 5000 });
    else setTimeout(run, 3000);
  }, []);

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          className="jw-breathe fixed bottom-6 end-6 z-[var(--jw-z-sticky)] hidden min-h-[56px] items-center gap-2.5 rounded-full bg-ink px-6 text-[1.02rem] font-semibold text-paper shadow-[var(--jw-shadow-deep)] transition-colors hover:bg-bronze-deep md:inline-flex"
        >
          <ChatBubbleLeftEllipsisIcon className="size-6" aria-hidden="true" />
          اكتبي لي الآن
        </button>
      )}
      {mounted && <ChatPanel open={open} onOpenChange={onOpenChange} />}
    </>
  );
}
