"use client";

import { ChatBubbleLeftEllipsisIcon } from "@heroicons/react/24/outline";
import { WhatsAppButton } from "@/presentation/site/Buttons";
import { useSite } from "@/presentation/site/SiteProvider";

export default function StickyBar() {
  const { openChat } = useSite();
  return (
    <div className="fixed inset-x-0 bottom-0 z-[var(--jw-z-sticky)] border-t border-line bg-ivory px-4 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-2.5 md:hidden">
      <div className="mx-auto flex max-w-xl gap-2">
        <WhatsAppButton label="واتساب" source="sticky_bar" className="flex-1 !px-4" />
        <button
          type="button"
          onClick={() => openChat("sticky_bar")}
          className="inline-flex min-h-[var(--jw-control-h)] flex-1 items-center justify-center gap-2 border border-ink/30 px-3 text-[0.95rem] font-semibold text-ink transition-colors hover:border-ink hover:bg-sand"
        >
          <ChatBubbleLeftEllipsisIcon className="size-5" aria-hidden="true" />
          اكتبي لي هنا
        </button>
      </div>
    </div>
  );
}
