import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/domain/brand/Brand";
import { GROUPS, landings, groupOf, servicesIndex } from "@/content/services";
import { WhatsAppNumberLine } from "@/presentation/site/Buttons";
import AssistantCard from "@/presentation/site/AssistantCard";
import SectionsBar from "@/presentation/site/SectionsBar";
import { Footer, PageHeader } from "@/presentation/site/Sections";
import { SectionHeading } from "@/presentation/site/Layout";
import SiteProvider from "@/presentation/site/SiteProvider";

export const metadata: Metadata = {
  title: `كل الأقسام | ${BRAND.name}`,
  description:
    "فك السحر والعين، الصلح بين الزوجين، عودة المودّة، رجوع الزوج، تيسير الزواج، الرقية والتحصين. مجلس خاص للنساء بهدوء وسرّية على واتساب، بلا وعود ولا ضغط.",
};

export default function ServicesHub() {
  return (
    <SiteProvider>
      <PageHeader source="hub-header" />
      <SectionsBar />
      <main>
        <section className="bg-ivory pb-10 pt-10 md:pb-14 md:pt-16">
          <div className="jw-shell">
            <div className="thread mb-10" aria-hidden="true" />
            <SectionHeading eyebrow={servicesIndex.title} title={servicesIndex.heading} lead={servicesIndex.lead} />
            <WhatsAppNumberLine source="hub-number" className="mt-5" />
          </div>
        </section>

        <AssistantCard
          topic="الخدمات"
          chips={["ما أعرف أي قسم يناسبني وأبي أحكي", "كم تكلفة الجلسة وكم تستغرق؟", "كيف تتم الجلسة وهل هي سرّية؟"]}
          source="hub-card"
        />

        <section className="bg-sand py-14 md:py-20">
          <div className="jw-shell space-y-12">
            {GROUPS.map((group) => (
              <div key={group}>
                <h2 className="display border-b border-line pb-4 text-[1.55rem] md:text-[1.9rem]">{group}</h2>
                <ul className="mt-2">
                  {landings
                    .filter((l) => groupOf(l) === group)
                    .map((l) => (
                      <li key={l.slug} className="border-b border-line/70">
                        <Link
                          href={`/s/${l.slug}`}
                          className="group grid gap-2 py-5 transition-colors md:grid-cols-[1fr_1.4fr_auto] md:items-baseline md:gap-8"
                        >
                          <h3 className="text-[1.16rem] font-semibold leading-snug group-hover:text-calm-deep">{l.title}</h3>
                          <p className="line-clamp-2 text-[0.97rem] leading-7 text-ink-soft">{l.lead}</p>
                          <span className="font-semibold text-calm-deep">التفاصيل ←</span>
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
