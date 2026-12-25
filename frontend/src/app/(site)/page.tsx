import AssistantCard from "@/presentation/site/AssistantCard";
import {
  About,
  AssistantIntro,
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
} from "@/presentation/site/Sections";
import SiteProvider from "@/presentation/site/SiteProvider";

export default function Home() {
  return (
    <SiteProvider>
      <Header />
      <main>
        <Hero />
        <AssistantCard
          topic="مشكلتكِ"
          chips={["عندي مشكلة وأبي أحكي لكِ", "أبحث عن رقية شرعية أو فك سحر", "كم تكلفة الجلسة وكم تستغرق؟"]}
          source="home-card"
        />
        <Recognition />
        <Services />
        <About />
        <Method />
        <Principles />
        <Privacy />
        <AssistantIntro />
        <Faq />
        <Prepare />
        <FinalCta />
      </main>
      <Footer />
    </SiteProvider>
  );
}
