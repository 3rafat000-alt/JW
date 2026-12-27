export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import Link from "next/link";
import { LockClosedIcon } from "@heroicons/react/24/outline";
import { ChatButton, WhatsAppButton, WhatsAppNumberLine } from "@/presentation/site/Buttons";
import AssistantCard from "@/presentation/site/AssistantCard";
import SectionsBar from "@/presentation/site/SectionsBar";
import { Faq, FinalCta, Footer, PageHeader, Principles, Privacy } from "@/presentation/site/Sections";
import { SectionHeading } from "@/presentation/site/Layout";
import SiteProvider from "@/presentation/site/SiteProvider";
import { getSiteContent } from "@/infrastructure/content/siteContent";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = await getSiteContent();
  const l = c.services.landings.find((x) => x.slug === slug);
  if (!l) return {};
  return {
    title: l.metaTitle,
    description: l.metaDescription,
    alternates: { canonical: `/s/${l.slug}` },
  };
}

export default async function LandingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await getSiteContent();
  const l = c.services.landings.find((x) => x.slug === slug);
  if (!l) return null;
  const ui = c.ui;
  const groups = [...new Set([...c.services.groups, ...c.services.landings.map((x) => x.group)])];

  return (
    <SiteProvider>
      <PageHeader source={`lp-${l.slug}-header`} />
      <SectionsBar />
      <main>
        <section className="bg-ivory pb-10 pt-10 md:pb-14 md:pt-16">
          <div className="jw-shell">
            <div className="thread mb-10" aria-hidden="true" />
            <div className="max-w-3xl unfold">
              <span className="jw-eyebrow mb-5">{l.eyebrow}</span>
              <h1 className="display text-[2.15rem] md:text-[3.15rem]">{l.title}</h1>
              <p className="mt-6 text-[1.1rem] leading-[1.95] text-ink-soft">{l.lead}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <WhatsAppButton label={ui.common.whatsappCta} source={`lp-${l.slug}-hero`} />
                <ChatButton label={ui.common.chatCta} source={`lp-${l.slug}-hero`} topic={l.eyebrow} />
              </div>
              <WhatsAppNumberLine source={`lp-${l.slug}-number`} className="mt-4" />
              <p className="mt-5 flex items-start gap-2 text-[0.95rem] text-ink-soft">
                <LockClosedIcon className="mt-1 size-5 shrink-0 text-bronze-deep" aria-hidden="true" />
                {ui.landing.privacyNote}
              </p>
            </div>
          </div>
        </section>

        <AssistantCard topic={l.eyebrow} chips={l.chips} source={`lp-${l.slug}-card`} />

        <section className="bg-sand py-14 md:py-20">
          <div className="jw-shell grid gap-10 md:grid-cols-[1fr_1.4fr] md:gap-16">
            <SectionHeading eyebrow={ui.landing.recognizeEyebrow} title={ui.landing.recognizeTitle} />
            <ul className="border-t border-line">
              {l.recognize.map((item) => (
                <li key={item} className="border-b border-line py-5 text-[1.08rem] leading-[1.9]">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-ivory py-14 md:py-20">
          <div className="jw-shell">
            <SectionHeading eyebrow={ui.landing.pathEyebrow} title={ui.landing.pathTitle} />
            <ol className="mt-8 border-t border-line">
              {l.help.map((h, i) => (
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

        <section className="bg-ivory py-12 md:py-16" aria-label="كل الأقسام">
          <div className="jw-shell space-y-8">
            <SectionHeading eyebrow={ui.landing.otherEyebrow} title={ui.common.otherServicesLabel} />
            {groups.map((group) => {
              const items = c.services.landings.filter((x) => x.slug !== l.slug && x.group === group);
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

        <Principles />
        <Privacy />
        <Faq items={l.faq} tone="sand" />
        <FinalCta />
      </main>
      <Footer />
    </SiteProvider>
  );
}
