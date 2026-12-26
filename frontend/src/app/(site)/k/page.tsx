import type { Metadata } from "next";
import { LockClosedIcon } from "@heroicons/react/24/outline";
import { BRAND } from "@/domain/brand/Brand";
import { kuwait } from "@/content/kuwait";
import { homeFaq } from "@/content/faqs";
import AssistantCard from "@/presentation/site/AssistantCard";
import { ChatButton, WhatsAppButton, WhatsAppNumberLine } from "@/presentation/site/Buttons";
import {
  About, AssistantIntro, Faq, FinalCta, Footer, Method, PageHeader, Prepare, Principles, Privacy, Recognition, Services,
} from "@/presentation/site/Sections";
import SiteProvider from "@/presentation/site/SiteProvider";

export const metadata: Metadata = {
  title: `شيخة روحانية للنساء في الكويت | ${BRAND.name}`,
  description:
    "مجلس خاص للنساء في الكويت: استشارة روحانية هادئة بالرقية الشرعية والأسباب المشروعة — فك السحر، الخلافات الزوجية، رجوع الزوج، عودة المودّة، تيسير الزواج. أمينة تردّ عليكِ فوراً ثم تكملين مع الشيخة جواهر على واتساب. بلا وعود ولا ضغط.",
  alternates: { canonical: "/k" },
};

export default function KuwaitPage() {
  return (
    <SiteProvider>
      <PageHeader source="kw-header" />
      <main>
        <section id="top" className="relative overflow-hidden bg-ivory pb-14 pt-10 md:pb-20 md:pt-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-40 start-1/2 h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-calm-wash/70 blur-3xl md:start-1/3"
          />
          <div className="jw-shell relative grid items-center gap-12 md:grid-cols-[1.15fr_.85fr] md:gap-16">
            <div className="unfold">
              <span className="jw-eyebrow mb-5">{kuwait.eyebrow}</span>
              <h1 className="display text-[2.25rem] md:text-[3.25rem]">{kuwait.title}</h1>
              <p className="mt-6 max-w-xl text-[1.1rem] leading-[1.95] text-ink-soft">{kuwait.lead}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <WhatsAppButton label={kuwait.primary} source="kw-hero" />
                <ChatButton label={kuwait.secondary} source="kw-hero" />
              </div>
              <WhatsAppNumberLine source="kw-hero-number" className="mt-4" />
              <p className="mt-6 flex items-start gap-2 text-[0.97rem] text-ink-soft">
                <LockClosedIcon className="mt-1 size-5 shrink-0 text-bronze-deep" aria-hidden="true" />
                {kuwait.note}
              </p>
              <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[0.95rem] font-semibold text-bronze-deep" aria-label="وعود المجلس">
                {kuwait.pillars.map((pillar) => (
                  <li key={pillar} className="flex items-center gap-2">
                    <span className="size-1.5 rotate-45 bg-gold" aria-hidden="true" />
                    {pillar}
                  </li>
                ))}
              </ul>
              <p className="mt-6 max-w-xl rounded-2xl border border-line bg-paper/70 px-4 py-3 text-[0.95rem] leading-[1.9] text-ink-soft">
                {kuwait.areas}
              </p>
            </div>

            <div className="relative">
              <div className="relative mx-auto w-full max-w-[330px]">
                <div className="soft-lift overflow-hidden rounded-t-[10rem] rounded-b-[1.75rem] border border-line bg-sand-deep p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/brand/portrait.jpg"
                    alt="الشيخة جواهر آل بندر"
                    width={400}
                    height={500}
                    className="aspect-[4/5] w-full rounded-t-[9rem] rounded-b-[1.25rem] object-cover object-[50%_22%]"
                  />
                </div>
                <div className="absolute -bottom-5 left-1/2 w-[min(19rem,92%)] -translate-x-1/2">
                  <ChatButton
                    label="جرّبي تسأليني هنا"
                    source="kw-portrait"
                    className="w-full !min-h-[56px] !rounded-2xl !border !border-line !bg-paper !text-ink !shadow-[var(--jw-shadow-lift)]"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <AssistantCard topic="الكويت" chips={kuwait.chips} source="kw-card" />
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
