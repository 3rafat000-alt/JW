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
          className="fixed bottom-5 end-5 z-[var(--jw-z-sticky)] hidden min-h-[var(--jw-control-h)] items-center gap-2 bg-[#E50046] px-5 text-[0.95rem] font-semibold text-white transition-colors hover:bg-[#C4003C] md:inline-flex"
        >
          <ChatBubbleLeftEllipsisIcon className="size-5" aria-hidden="true" />
          احكي لي هنا
        </button>
      )}
      {mounted && <ChatPanel open={open} onOpenChange={onOpenChange} />}
    </>
  );
}
