export const dynamic = "force-dynamic";

import AssistantCard from "@/presentation/site/AssistantCard";
import {
  About,
  Faq,
  FinalCta,
  Footer,
  Header,
  Hero,
  Method,
  Prepare,
  Principles,
  Privacy,
  Recognition,
  Services,
  Story,
  ValueProps,
} from "@/presentation/site/Sections";
import SiteProvider from "@/presentation/site/SiteProvider";
import { getSiteContent } from "@/infrastructure/content/siteContent";
import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { url: "/" },
};

export default async function Home() {
  const content = await getSiteContent();
  /** بيانات منظّمة مطابقة لما يظهر فعلاً في الصفحة (المؤسسة، الموقع، والأسئلة الشائعة). */
  const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://jw.zanjour.com/#organization",
      name: "نهلى آل شامان",
      alternateName: "مجلس نهلى الخاص",
      url: "https://jw.zanjour.com",
      description:
        "مجلس خاص للنساء للإصغاء والإرشاد والرقية الشرعية والأسباب المشروعة، مع الشيخة نهلى آل شامان ومساعدة الاستقبال الذكية أمينة.",
    },
    {
      "@type": "WebSite",
      "@id": "https://jw.zanjour.com/#website",
      url: "https://jw.zanjour.com",
      name: "نهلى آل شامان",
      inLanguage: "ar",
      publisher: { "@id": "https://jw.zanjour.com/#organization" },
    },
    {
      "@type": "FAQPage",
      "@id": "https://jw.zanjour.com/#faq",
      mainEntity: content.faqs.homeFaq.items.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
  ],
  };

  return (
    <SiteProvider>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Header />
      <main>
        <Hero />
        <AssistantCard
          topic={content.home.assistant.topic}
          chips={content.home.assistant.chips}
          source="home-card"
        />
        <Story />
        <Recognition />
        <ValueProps />
        <Services />
        <About />
        <Method />
        <Principles />
        <Privacy />
        <Faq />
        <Prepare />
        <FinalCta />
      </main>
      <Footer />
    </SiteProvider>
  );
}
