export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/domain/brand/Brand";
import { getSiteContent } from "@/infrastructure/content/siteContent";
import { Footer, PageHeader } from "@/presentation/site/Sections";
import SiteProvider from "@/presentation/site/SiteProvider";

export async function generateMetadata(): Promise<Metadata> {
  const c = await getSiteContent();
  return {
    title: `${c.privacy.title} | ${BRAND.name}`,
    description: c.privacy.description,
    alternates: { canonical: "/privacy" },
  };
}

export default async function PrivacyPage() {
  const c = await getSiteContent();
  const page = c.privacy;
  return (
    <SiteProvider>
      <PageHeader source="privacy-header" />
      <main className="bg-ivory pb-16 pt-10 md:pt-14">
        <div className="mx-auto max-w-3xl px-5 md:px-8">
          <Link href="/" className="inline-flex min-h-11 items-center text-[0.95rem] font-semibold text-calm-deep hover:underline">
            ← {c.ui.common.backHome}
          </Link>
          <div className="thread mb-8 mt-6" aria-hidden="true" />
          <span className="jw-eyebrow mb-4">{c.ui.privacy.eyebrow}</span>
          <h1 className="display text-[2.2rem] md:text-[2.8rem]">{page.title}</h1>
          <p className="mt-2 text-ink-soft">{BRAND.name}</p>
          <div className="mt-10 space-y-9">
            {page.sections.map((section) => (
              <section key={section.title} className="border-t border-line pt-6">
                <h2 className="text-[1.3rem] font-semibold">{section.title}</h2>
                <ul className="mt-3 space-y-2.5 text-[1.05rem] leading-[1.9] text-ink-soft">
                  {section.body.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <p className="mt-10 text-[0.9rem] text-ink-muted">{c.ui.privacy.updatedLabel}: {page.updatedAt}.</p>
        </div>
      </main>
      <Footer />
    </SiteProvider>
  );
}
