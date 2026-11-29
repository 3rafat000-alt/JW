import SiteProvider from "@/components/site/SiteProvider";
import AssistantCard from "@/components/site/AssistantCard";
import SectionsBar from "@/components/site/SectionsBar";
import {
  About, AssistantIntro, Faq, FinalCta, Footer, Header, Hero, Method, Prepare,
  Principles, Privacy, Recognition, Services,
} from "@/components/site/Sections";

export default function Home() {
  return (
    <SiteProvider>
      <Header />
      <SectionsBar />
      <main>
        <Hero />
        <AssistantCard topic="مشكلتكِ" chips={["عندي مشكلة وأبي أحكي لكِ", "أبحث عن رقية شرعية أو فك سحر", "كم تكلفة الجلسة وكم تستغرق؟"]} source="home-card" />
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
