import Link from "next/link";
import { LockClosedIcon } from "@heroicons/react/24/outline";
import type { Landing } from "@/domain/consultation/Landing";
import type { CountryKey } from "@/content/gulf";
import type { SiteContent } from "@/content/siteDefaults";
import AssistantCard from "@/presentation/site/AssistantCard";
import { ChatButton, WhatsAppButton, WhatsAppNumberLine } from "@/presentation/site/Buttons";
import {
  About, Faq, FinalCta, Footer, Method, PageHeader, Principles, Privacy, Recognition, Services,
} from "@/presentation/site/Sections";
import { SectionHeading } from "@/presentation/site/Layout";
import SiteProvider from "@/presentation/site/SiteProvider";

/** صفحة هبوط لدولة خليجية وباب محدّد من أبواب المجلس. */
export default function CountryLanding({
  country,
  landing,
  content,
}: {
  country: CountryKey;
  landing: Landing;
  content: SiteContent;
}) {
  const cfg = content.gulf[country];
  const ui = content.ui;
  const otherGroups = [...new Set([...content.services.groups, ...content.services.landings.map((x) => x.group)])];

  return (
    <SiteProvider>
      <PageHeader source={`${country}-${landing.slug}-header`} />
      <main>
        <section className="relative bg-ivory pb-10 pt-10 md:pb-14 md:pt-16">
          <div className="jw-shell relative">
            <div className="thread mb-10" aria-hidden="true" />
            <div className="max-w-3xl unfold">
              <span className="jw-eyebrow mb-5">{landing.eyebrow} · مجلس خاص للنساء في {cfg.name}</span>
              <h1 className="display text-[clamp(1.9rem,4vw,2.7rem)]">{landing.title}</h1>
              <p className="mt-4 text-[1.02rem] leading-[1.9] text-ink-soft">{landing.lead}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <WhatsAppButton label={ui.common.whatsappCta} source={`${country}-${landing.slug}-hero`} />
                <ChatButton label={ui.common.chatCta} source={`${country}-${landing.slug}-hero`} topic={landing.eyebrow} />
              </div>
              <WhatsAppNumberLine source={`${country}-${landing.slug}-number`} className="mt-4" />
              <p className="mt-5 flex items-start gap-2 text-[0.95rem] text-ink-soft">
                <LockClosedIcon className="mt-1 size-5 shrink-0 text-bronze-deep" aria-hidden="true" />
                {ui.landing.countryNote}
              </p>
              <p className="mt-4 text-[0.93rem] leading-7 text-ink-soft">{cfg.areas}</p>
            </div>
          </div>
        </section>

        <AssistantCard topic={landing.eyebrow} chips={landing.chips} source={`${country}-${landing.slug}-card`} />

        <section className="bg-sand py-10 md:py-14">
          <div className="jw-shell grid gap-10 md:grid-cols-[1fr_1.4fr] md:gap-16">
            <SectionHeading eyebrow={ui.landing.recognizeEyebrow} title={ui.landing.recognizeTitle} />
            <ul className="border-t border-line">
              {landing.recognize.map((item) => (
                <li key={item} className="border-b border-line py-5 text-[1.08rem] leading-[1.9]">{item}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-ivory py-10 md:py-14">
          <div className="jw-shell">
            <SectionHeading eyebrow={ui.landing.pathEyebrow} title={ui.landing.pathTitle} />
            <ol className="mt-8 border-t border-line">
              {landing.help.map((h, i) => (
                <li key={h.title} className="grid gap-3 border-b border-line py-6 md:grid-cols-[3rem_1fr_1.4fr] md:items-baseline md:gap-8">
                  <span className="text-[1.2rem] font-semibold text-bronze-deep" aria-hidden="true">
                    {i + 1}
                  </span>
                  <h3 className="text-[1.18rem] font-semibold">{h.title}</h3>
                  <p className="leading-[1.9] text-ink-soft">{h.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bg-ivory py-10 md:py-14" aria-label="كل الأقسام">
          <div className="jw-shell space-y-8">
            <SectionHeading eyebrow={ui.landing.otherEyebrow} title={ui.common.otherServicesLabel} />
            {otherGroups.map((group) => {
              const items = content.services.landings.filter((x) => x.slug !== landing.slug && x.group === group);
              return items.length ? (
                <div key={group}>
                  <h3 className="mb-3 border-b border-line pb-2 text-[1.05rem] font-semibold text-bronze-deep">{group}</h3>
                  <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((x) => (
                      <li key={x.slug}>
                        <Link
                          href={`/s/${x.slug}`}
                          className="flex min-h-14 items-center border-b border-line px-1 font-medium text-ink transition-colors hover:text-calm-deep"
                        >
                          {x.title} ←
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null;
            })}
          </div>
        </section>

        <Recognition />
        <Services />
        <About />
        <Method />
        <Principles />
        <Privacy />
        <Faq items={landing.faq} tone="sand" />
        <FinalCta />
      </main>
      <Footer />
    </SiteProvider>
  );
}
