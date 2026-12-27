export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import Link from "next/link";
import { WhatsAppNumberLine } from "@/presentation/site/Buttons";
import AssistantCard from "@/presentation/site/AssistantCard";
import SectionsBar from "@/presentation/site/SectionsBar";
import { Footer, PageHeader } from "@/presentation/site/Sections";
import { SectionHeading } from "@/presentation/site/Layout";
import SiteProvider from "@/presentation/site/SiteProvider";
import { getSiteContent } from "@/infrastructure/content/siteContent";

export async function generateMetadata(): Promise<Metadata> {
  const c = await getSiteContent();
  return {
    title: c.ui.hub.metaTitle,
    description: c.ui.hub.metaDescription,
    alternates: { canonical: "/s" },
  };
}

export default async function ServicesHub() {
  const c = await getSiteContent();
  const { landings, index } = c.services;
  const groups = [...new Set([...c.services.groups, ...landings.map((l) => l.group)])];
  return (
    <SiteProvider>
      <PageHeader source="hub-header" />
      <SectionsBar />
      <main>
        <section className="bg-ivory pb-10 pt-10 md:pb-14 md:pt-16">
          <div className="jw-shell">
            <div className="thread mb-10" aria-hidden="true" />
            <SectionHeading eyebrow={index.title} title={index.heading} lead={index.lead} />
            <WhatsAppNumberLine source="hub-number" className="mt-5" />
          </div>
        </section>

        <AssistantCard topic={c.ui.hub.topic} chips={c.ui.hub.chips} source="hub-card" />

        <section className="bg-sand py-14 md:py-20">
          <div className="jw-shell space-y-12">
            {groups.map((group) => (
              <div key={group}>
                <h2 className="display border-b border-line pb-4 text-[1.55rem] md:text-[1.9rem]">{group}</h2>
                <ul className="mt-2">
                  {landings
                    .filter((l) => l.group === group)
                    .map((l) => (
                      <li key={l.slug} className="border-b border-line/70">
                        <Link
                          href={`/s/${l.slug}`}
                          className="group grid gap-2 py-5 transition-colors md:grid-cols-[1fr_1.4fr_auto] md:items-baseline md:gap-8"
                        >
                          <h3 className="text-[1.16rem] font-semibold leading-snug group-hover:text-calm-deep">{l.title}</h3>
                          <p className="line-clamp-2 text-[0.97rem] leading-7 text-ink-soft">{l.lead}</p>
                          <span className="font-semibold text-calm-deep">{c.ui.common.detailsLabel} ←</span>
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </SiteProvider>
  );
}
