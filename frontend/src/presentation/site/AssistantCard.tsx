"use client";

import { ChatBubbleLeftEllipsisIcon } from "@heroicons/react/24/outline";
import { useSite } from "@/presentation/site/SiteProvider";

/**
 * دعوة للمحادثة داخل الصفحة: نتكلّم بصوت المجلس، ونقترح أسئلة تبدأ بها المحادثة.
 * الإفصاح الكامل عن الطبيعة الآلية موجود في صفحة الخصوصية وفي الأسئلة الشائعة.
 */
export default function AssistantCard({ topic, chips, source }: { topic: string; chips: string[]; source: string }) {
  const { openChat, assistantName } = useSite();
  return (
    <section aria-label="ابدئي المحادثة" className="bg-ivory pb-8 md:pb-10">
      <div className="jw-shell">
        <div className="border border-line bg-paper">
          <div className="flex items-center gap-3 border-b border-line bg-[#F7F7F8] px-4 py-3.5 text-ink md:px-5">
            <span className="grid size-11 shrink-0 place-items-center bg-sand text-[1.1rem] font-bold text-[#E50046]" aria-hidden="true">
              أ
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[1rem] font-semibold leading-tight">{assistantName}</p>
              <p className="flex items-center gap-1.5 text-[0.83rem] text-ink-soft">
                <span className="inline-block size-2 bg-[#E50046]" aria-hidden="true" />
                مساعدة الشيخة نهلى · تسمعكِ الآن
              </p>
            </div>
          </div>

          <div className="grid gap-5 px-4 py-5 md:grid-cols-[1.2fr_1fr] md:gap-8 md:px-6">
            <div>
              <p className="max-w-[94%] border border-line bg-ivory px-4 py-3.5 text-[1rem] leading-[1.85]">
                أهلاً فيج 🤍 هل تقرئين عن «{topic}» وتحسّين إن هذا اللي يصير معكِ؟ احكي لي بكلماتكِ وش اللي ثقيل على قلبكِ، وأنا سامعتكِ؛ ومتى ما حبّيتِ نكمّل بسرّية على واتساب مع الشيخة نهلى.
              </p>
              <p className="mt-3 text-[0.88rem] text-ink-soft">كلامكِ سرّي، وما يُشارك مع أحد.</p>
            </div>

            <div>
              <p className="text-[0.92rem] font-semibold text-ink-soft">اختاري اللي يناسبكِ واكتبي لي:</p>
              <ul className="mt-2.5 flex flex-wrap gap-2">
                {chips.map((chip) => (
                  <li key={chip}>
                    <button
                      type="button"
                      onClick={() => openChat(source, { topic, starter: chip })}
                      className="min-h-10 border border-line bg-ivory px-3.5 py-2 text-start text-[0.9rem] font-medium text-ink transition-colors hover:border-ink hover:bg-sand"
                    >
                      {chip}
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => openChat(source, { topic })}
                className="mt-4 inline-flex min-h-[var(--jw-control-h)] w-full items-center justify-center gap-2 bg-[#E50046] px-5 text-[0.97rem] font-semibold text-white transition-colors hover:bg-[#C4003C]"
              >
                <ChatBubbleLeftEllipsisIcon className="size-5" aria-hidden="true" />
                احكي لي هنا بهدوء
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
