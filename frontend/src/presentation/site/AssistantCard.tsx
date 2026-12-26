"use client";

import { ChatBubbleLeftEllipsisIcon } from "@heroicons/react/24/outline";
import { WhatsAppNumberLine } from "@/presentation/site/Buttons";
import { useSite } from "@/presentation/site/SiteProvider";

/**
 * دعوة للمحادثة داخل الصفحة: نتكلّم بصوت المجلس، ونقترح أسئلة تبدأ بها المحادثة.
 * الإفصاح الكامل عن الطبيعة الآلية موجود في صفحة الخصوصية وفي الأسئلة الشائعة.
 */
export default function AssistantCard({ topic, chips, source }: { topic: string; chips: string[]; source: string }) {
  const { openChat, assistantName } = useSite();
  return (
    <section aria-label="ابدئي المحادثة" className="bg-ivory pb-12 md:pb-16">
      <div className="jw-shell">
        <div className="border border-ink bg-paper">
          <div className="flex items-center gap-3 border-b border-line bg-[#171716] px-5 py-4 text-white">
            <span className="grid size-12 shrink-0 place-items-center bg-white text-[1.2rem] font-bold text-black" aria-hidden="true">
              أ
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[1.05rem] font-semibold leading-tight">{assistantName}</p>
              <p className="flex items-center gap-1.5 text-[0.86rem] text-white/70">
                <span className="inline-block size-2 bg-[#c84458]" aria-hidden="true" />
                مساعدة الشيخة نهلى · تسمعكِ الآن
              </p>
            </div>
          </div>

          <div className="grid gap-7 px-5 py-6 md:grid-cols-[1.2fr_1fr] md:gap-10 md:px-7">
            <div>
              <p className="max-w-[94%] border border-line bg-ivory px-5 py-4 text-[1.05rem] leading-[1.9]">
                أهلاً فيج 🤍 هل تقرئين عن «{topic}» وتحسّين إن هذا اللي يصير معكِ؟ احكي لي بكلماتكِ وش اللي ثقيل على قلبكِ، وأنا سامعتكِ؛ ومتى ما حبّيتِ نكمّل بسرّية على واتساب مع الشيخة نهلى.
              </p>
              <p className="mt-4 text-[0.9rem] text-ink-soft">كلامكِ سرّي، وما يُشارك مع أحد.</p>
            </div>

            <div>
              <p className="text-[0.96rem] font-semibold text-ink-soft">اختاري اللي يناسبكِ واكتبي لي:</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {chips.map((chip) => (
                  <li key={chip}>
                    <button
                      type="button"
                      onClick={() => openChat(source, { topic, starter: chip })}
                      className="min-h-11 border border-line bg-ivory px-4 py-2 text-start text-[0.95rem] font-medium text-ink transition-colors hover:border-ink hover:bg-sand"
                    >
                      {chip}
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => openChat(source, { topic })}
                className="mt-5 inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 bg-[#c84458] px-6 text-[1.02rem] font-semibold text-white transition-colors hover:bg-[#a52b40]"
              >
                <ChatBubbleLeftEllipsisIcon className="size-6" aria-hidden="true" />
                احكي لي هنا بهدوء
              </button>
              <WhatsAppNumberLine source={`${source}_number`} className="mt-4" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
