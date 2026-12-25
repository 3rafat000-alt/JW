import type { FaqItem } from "./Faq";

export type LandingGroup = "العلاقات والزواج" | "السحر والعين والتحصين" | "الرقية والتواصل";

export type HelpStep = {
  title: string;
  body: string;
};

/** صفحة هبوط موضوعية: كل صفحة تطابق نيّة بحث محدّدة. لا وعود بنتائج. */
export type Landing = {
  slug: string;
  group: LandingGroup;
  /** عنوان الصفحة (H1) — يطابق كلمات البحث */
  title: string;
  metaTitle: string;
  metaDescription: string;
  /** شارة قصيرة للفهرس والشرائح */
  eyebrow: string;
  lead: string;
  recognize: string[];
  help: HelpStep[];
  faq: FaqItem[];
  /** أسئلة جاهزة تبدأ بها المحادثة مع أمينة */
  chips: string[];
};
