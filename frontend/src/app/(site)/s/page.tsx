import type { Metadata } from "next";
import Link from "next/link";
import SiteProvider from "@/components/site/SiteProvider";
import AssistantCard from "@/components/site/AssistantCard";
import SectionsBar from "@/components/site/SectionsBar";
import { WhatsAppButton, WhatsAppNumberLine } from "@/components/site/Buttons";
import { Footer } from "@/components/site/Sections";
import { brand } from "@/content/site";
import { GROUPS, groupOf, landings } from "@/content/landing";

export const metadata: Metadata = {
  title: "كل الخدمات | جواهر آل بندر",
  description: "فك السحر والعين، الصلح بين الزوجين، عودة المودّة، رجوع الزوج، تيسير الزواج، الرقية والتحصين. استشارة سرّية بهدوء على واتساب، بلا وعود ولا ضغط.",
  alternates: { canonical: "/s" },
  robots: { index: true, follow: true },
};

export default function ServicesHub() {
  return (
    <SiteProvider>
      <header className="sticky top-0 z-20 border-b border-line bg-paper">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 md:px-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <Link href="/" aria-label={brand.name}><img src="/brand/logo.svg" alt={brand.name} width={150} height={40} className="h-11 w-auto" /></Link>
          <WhatsAppButton label="واتساب" source="hub-header" className="!min-h-[44px] !px-5" />
        </div>
      </header>
      <SectionsBar />
      <main>
        <section className="bg-paper pb-10 pt-10 md:pb-14 md:pt-16">
          <div className="mx-auto w-full max-w-6xl px-5 md:px-8">
            <div className="thread mb-10" aria-hidden="true" />
            <h1 className="display text-[2.2rem] md:text-[3rem]">اختاري اللي يخصّكِ</h1>
            <p className="mt-6 max-w-2xl text-[1.1rem] leading-[1.95] text-ink-soft">كل قسم يشرح بصدق وش نقدّمه وش ما نقدّمه. اختاري قسمكِ، أو اكتبي لي مباشرة على واتساب وأرشدكِ إلى الأنسب.</p>
            <WhatsAppNumberLine source="hub-number" className="mt-4" />
          </div>
        </section>
        <AssistantCard topic="الخدمات" chips={["ما أعرف أي قسم يناسبني وأبي أحكي", "كم تكلفة الجلسة وكم تستغرق؟", "كيف تتم الجلسة وهل هي سرّية؟"]} source="hub-card" />
        <section className="bg-sand py-14 md:py-20">
          <div className="mx-auto w-full max-w-6xl space-y-12 px-5 md:px-8">
            {GROUPS.map((g) => (
              <div key={g}>
                <h2 className="display border-b border-line pb-4 text-[1.55rem] md:text-[1.9rem]">{g}</h2>
                <ul className="mt-2">
                  {landings.filter((l) => groupOf(l) === g).map((l) => (
                    <li key={l.slug} className="border-b border-line/70">
                      <Link href={`/s/${l.slug}`} className="group grid gap-2 py-5 md:grid-cols-[1fr_1.4fr_auto] md:items-baseline md:gap-8">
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
