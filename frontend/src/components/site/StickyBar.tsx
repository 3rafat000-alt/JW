"use client";

import { ChatBubbleLeftEllipsisIcon } from "@heroicons/react/24/outline";
import { WhatsAppButton } from "./Buttons";
import { useSite } from "./SiteProvider";

export default function StickyBar() {
  const { openChat } = useSite();
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur md:hidden">
      <div className="mx-auto flex max-w-xl gap-2.5">
        <WhatsAppButton label="واتساب" source="sticky_bar" className="flex-1" />
        <button
          type="button"
          onClick={() => openChat("sticky_bar")}
          className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl border border-ink/25 text-[1.05rem] font-semibold text-ink"
        >
          <ChatBubbleLeftEllipsisIcon className="size-6" aria-hidden="true" />
          اكتبي لي هنا
        </button>
      </div>
    </div>
  );
}
