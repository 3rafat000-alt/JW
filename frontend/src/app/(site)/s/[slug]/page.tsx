import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LockClosedIcon } from "@heroicons/react/24/outline";
import SiteProvider from "@/components/site/SiteProvider";
import { ChatButton, WhatsAppButton, WhatsAppNumberLine } from "@/components/site/Buttons";
import { AssistantIntro, FinalCta, Footer, Principles, Privacy } from "@/components/site/Sections";
import Link from "next/link";
import { brand } from "@/content/site";
import { GROUPS, chipsOf, groupOf, landingBySlug, landings } from "@/content/landing";
import AssistantCard from "@/components/site/AssistantCard";
import SectionsBar from "@/components/site/SectionsBar";

export function generateStaticParams() {
  return landings.map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const l = landingBySlug((await params).slug);
  if (!l) return {};
  return {
    title: l.metaTitle,
    description: l.metaDescription,
    alternates: { canonical: `/s/${l.slug}` },
    robots: { index: true, follow: true },
  };
}

export default async function LandingPage({ params }: { params: Promise<{ slug: string }> }) {
  const l = landingBySlug((await params).slug);
  if (!l) notFound();

  return (
    <SiteProvider>
      <header className="sticky top-0 z-20 border-b border-line bg-paper">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 md:px-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <Link href="/" aria-label={brand.name}><img src="/brand/logo.svg" alt={brand.name} width={150} height={40} className="h-11 w-auto" /></Link>
          <WhatsAppButton label="واتساب" source={`lp-${l.slug}-header`} className="!min-h-[44px] !px-5" />
        </div>
      </header>

      <SectionsBar current={l.slug} />
      <main>
        <section className="bg-paper pb-10 pt-10 md:pb-14 md:pt-16">
          <div className="mx-auto w-full max-w-6xl px-5 md:px-8">
            <div className="thread mb-10" aria-hidden="true" />
            <div className="max-w-3xl unfold">
              <h1 className="display text-[2.2rem] md:text-[3.3rem]">{l.title}</h1>
              <p className="mt-6 text-[1.12rem] leading-[1.95] text-ink-soft">{l.lead}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <WhatsAppButton label="اكتبي لنا على واتساب" source={`lp-${l.slug}-hero`} />
                <ChatButton label="ابدئي محادثة الآن" source={`lp-${l.slug}-hero`} topic={l.eyebrow} />
              </div>
              <WhatsAppNumberLine source={`lp-${l.slug}-number`} className="mt-4" />
              <p className="mt-5 flex items-start gap-2 text-[0.95rem] text-ink-soft">
                <LockClosedIcon className="mt-1 size-5 shrink-0 text-bronze-deep" aria-hidden="true" />
                أردّ عليكِ هنا بصوت جواهر، ثم نكمل بخصوصية على واتساب متى ما حبّيتِ. بلا ضغط ولا وعود.
              </p>
            </div>
          </div>
        </section>

        <AssistantCard topic={l.eyebrow} chips={chipsOf(l)} source={`lp-${l.slug}-card`} />

        <section className="bg-sand py-14 md:py-20">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 md:grid-cols-[1fr_1.4fr] md:gap-16 md:px-8">
            <h2 className="display text-[1.65rem] md:text-[2.1rem]">هل تجدين نفسكِ هنا؟</h2>
            <ul className="border-t border-line">
              {l.recognize.map((t) => <li key={t} className="border-b border-line py-5 text-[1.1rem] leading-[1.9]">{t}</li>)}
            </ul>
          </div>
        </section>

        <section className="bg-paper py-14 md:py-20">
          <div className="mx-auto w-full max-w-6xl px-5 md:px-8">
            <h2 className="display text-[1.65rem] md:text-[2.1rem]">كيف نرافقكِ</h2>
            <ol className="mt-8 border-t border-line">
              {l.help.map((h, i) => (
                <li key={h.title} className="grid gap-3 border-b border-line py-6 md:grid-cols-[3rem_1fr_1.4fr] md:items-baseline md:gap-8">
                  <span className="text-[1.2rem] font-semibold text-bronze-deep" aria-hidden="true">{i + 1}</span>
                  <h3 className="text-[1.18rem] font-semibold">{h.title}</h3>
                  <p className="text-ink-soft">{h.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bg-paper py-12 md:py-16" aria-label="كل الأقسام">
          <div className="mx-auto w-full max-w-6xl space-y-8 px-5 md:px-8">
            <h2 className="display text-[1.5rem] md:text-[1.9rem]">أقسام أخرى قد تبحثين عنها</h2>
            {GROUPS.map((g) => {
              const items = landings.filter((x) => x.slug !== l.slug && groupOf(x) === g);
              return items.length ? (
                <div key={g}>
                  <h3 className="mb-3 border-b border-line pb-2 text-[1.05rem] font-semibold text-bronze-deep">{g}</h3>
                  <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((x) => (
                      <li key={x.slug}><Link href={`/s/${x.slug}`} className="flex min-h-14 items-center border-b border-line px-1 font-medium text-ink hover:text-calm-deep">{x.title} ←</Link></li>
                    ))}
                  </ul>
                </div>
              ) : null;
            })}
          </div>
        </section>

        <Principles />
        <Privacy />
        <AssistantIntro />

        <section className="bg-sand py-14 md:py-20">
          <div className="mx-auto w-full max-w-3xl px-5 md:px-8">
            <h2 className="display text-[1.65rem] md:text-[2.1rem]">أسئلة شائعة</h2>
            <div className="mt-6 border-y border-line">
              {l.faq.map((f) => (
                <details key={f.q} className="group border-b border-line py-4 last:border-b-0">
                  <summary className="cursor-pointer list-none text-[1.12rem] font-semibold">{f.q}</summary>
                  <p className="mt-2 leading-[1.9] text-ink-soft">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <FinalCta />
      </main>
      <Footer />
    </SiteProvider>
  );
}
