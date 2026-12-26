import type { Metadata } from "next";
import { LockClosedIcon } from "@heroicons/react/24/outline";
import { BRAND } from "@/domain/brand/Brand";
import { GULF, type CountryKey } from "@/content/gulf";
import { homeFaq } from "@/content/faqs";
import AssistantCard from "@/presentation/site/AssistantCard";
import { ChatButton, WhatsAppButton, WhatsAppNumberLine } from "@/presentation/site/Buttons";
import {
  About, AssistantIntro, Faq, FinalCta, Footer, Method, PageHeader, Prepare, Principles, Privacy, Recognition, Services,
} from "@/presentation/site/Sections";
import SiteProvider from "@/presentation/site/SiteProvider";

export function countryMetadata(key: CountryKey): Metadata {
  const cfg = GULF[key];
  return {
    title: `شيخة روحانية للنساء في ${cfg.name} | ${BRAND.name}`,
    description: `مجلس خاص للنساء في ${cfg.name}: استشارة روحانية هادئة بالرقية الشرعية والأسباب المشروعة — فك السحر، الخلافات الزوجية، رجوع الزوج، عودة المودّة، تيسير الزواج. أمينة تردّ عليكِ فوراً ثم تكملين مع الشيخة نهلى على واتساب. بلا وعود ولا ضغط.`,
    alternates: { canonical: `/${cfg.key}` },
  };
}

/** الصفحة الرئيسية لدولة خليجية (الكويت / قطر / الإمارات). */
export default function CountryPage({ country }: { country: CountryKey }) {
  const cfg = GULF[country];
  return (
    <SiteProvider>
      <PageHeader source={`${country}-header`} />
      <main>
        <section id="top" className="relative bg-ivory pb-14 pt-10 md:pb-20 md:pt-16">
          <div className="jw-shell relative grid items-center gap-12 md:grid-cols-[1.15fr_.85fr] md:gap-16">
            <div className="unfold">
              <span className="jw-eyebrow mb-5">{cfg.eyebrow}</span>
              <h1 className="display text-[2.25rem] md:text-[3.25rem]">{cfg.title}</h1>
              <p className="mt-6 max-w-xl text-[1.1rem] leading-[1.95] text-ink-soft">{cfg.lead}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <WhatsAppButton label="اكتبي لي على واتساب" source={`${country}-hero`} />
                <ChatButton label="احكي لي هنا بهدوء" source={`${country}-hero`} />
              </div>
              <WhatsAppNumberLine source={`${country}-hero-number`} className="mt-4" />
              <p className="mt-6 flex items-start gap-2 text-[0.97rem] text-ink-soft">
                <LockClosedIcon className="mt-1 size-5 shrink-0 text-bronze-deep" aria-hidden="true" />
                أمينة، مساعدتي الذكية، تردّ عليكِ فوراً هنا؛ وتكملين معي بنفسي على واتساب متى ما حبّيتِ.
              </p>
              <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[0.95rem] font-semibold text-bronze-deep" aria-label="وعود المجلس">
                {["للنساء فقط", "بسرّية تامة", "بلا وعود ولا ضغط"].map((pillar) => (
                  <li key={pillar} className="flex items-center gap-2">
                    <span className="size-1.5 rotate-45 bg-gold" aria-hidden="true" />
                    {pillar}
                  </li>
                ))}
              </ul>
              <p className="mt-6 max-w-xl border-s-2 border-[#c84458] bg-paper px-4 py-3 text-[0.95rem] leading-[1.9] text-ink-soft">
                {cfg.areas}
              </p>
            </div>

            <div className="relative">
              <div className="relative mx-auto w-full max-w-[330px]">
                <div className="overflow-hidden border border-ink bg-white p-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/brand/portrait-nahla.jpg"
                    alt="الشيخة نهلى آل شامان"
                    width={400}
                    height={500}
                    className="aspect-[4/5] w-full object-cover object-[50%_18%] grayscale"
                  />
                </div>
                <div className="absolute -bottom-5 left-1/2 w-[min(19rem,92%)] -translate-x-1/2">
                  <ChatButton
                    label="احكي لي هنا بهدوء"
                    source={`${country}-portrait`}
                    className="w-full !min-h-[56px] !border !border-ink !bg-paper !text-ink"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <AssistantCard topic={cfg.name} chips={cfg.chips} source={`${country}-card`} />
        <Recognition />
        <Services />
        <About />
        <Method />
        <Principles />
        <Privacy />
        <AssistantIntro />
        <Faq items={homeFaq.items} />
        <Prepare />
        <FinalCta />
      </main>
      <Footer />
    </SiteProvider>
  );
}
