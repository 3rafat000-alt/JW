"use client";

import { ChatBubbleLeftEllipsisIcon } from "@heroicons/react/24/outline";
import { useSite } from "./SiteProvider";
import { WhatsAppNumberLine } from "./Buttons";

/**
 * دعوة للمحادثة داخل الصفحة: نتكلّم باسم جواهر، ونقترح أسئلة تبدأ بها المحادثة.
 * لا شريط تعريفي آلي؛ الإفصاح يكون عند السؤال المباشر فقط.
 */
export default function AssistantCard({ topic, chips, source }: { topic: string; chips: string[]; source: string }) {
  const { openChat } = useSite();
  return (
    <section aria-label="ابدئي المحادثة" className="bg-paper pb-12 md:pb-16">
      <div className="mx-auto w-full max-w-6xl px-5 md:px-8">
        <div className="soft-lift border border-line bg-white">
          <div className="flex items-center gap-3 border-b border-line bg-sand/60 px-5 py-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-[1.25rem] font-semibold text-paper" aria-hidden="true">ج</span>
            <div className="min-w-0 flex-1">
              <p className="text-[1.05rem] font-semibold leading-tight">جواهر</p>
              <p className="flex items-center gap-1.5 text-[0.88rem] text-ink-soft">
                <span className="size-2 rounded-full bg-calm" aria-hidden="true" />أسمعكِ الآن
              </p>
            </div>
          </div>

          <div className="grid gap-7 px-5 py-6 md:grid-cols-[1.2fr_1fr] md:gap-10 md:px-7">
            <div>
              <p className="max-w-[94%] rounded-2xl rounded-ss-sm bg-sand px-5 py-4 text-[1.05rem] leading-[1.9]">
                أهلاً فيج 🤍 أراكِ تقرئين عن «{topic}». احكي لي بكلماتكِ وش اللي يصير معكِ، وأنا سامعتكِ؛ ومتى ما حبّيتِ نكمّل بخصوصية، أنا معكِ على واتساب.
              </p>
              <p className="mt-4 text-[0.9rem] text-ink-soft">كلامكِ سرّي، وما يُشارك مع أحد.</p>
            </div>

            <div>
              <p className="text-[0.98rem] font-semibold text-ink-soft">اختاري اللي يناسبكِ واكتبي لي:</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {chips.map((c) => (
                  <li key={c}>
                    <button type="button" onClick={() => openChat(source, { topic, starter: c })}
                      className="min-h-11 rounded-xl border border-line bg-paper px-4 py-2 text-start text-[0.97rem] font-medium text-ink transition-colors hover:border-bronze hover:bg-sand">
                      {c}
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => openChat(source, { topic })}
                className="mt-5 inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 bg-calm px-6 text-[1.05rem] font-semibold text-white transition-colors hover:bg-calm-deep">
                <ChatBubbleLeftEllipsisIcon className="size-6" aria-hidden="true" />ابدئي المحادثة الآن
              </button>
              <WhatsAppNumberLine source={`${source}_number`} className="mt-4" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
