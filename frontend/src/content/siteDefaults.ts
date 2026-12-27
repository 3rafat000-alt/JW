import * as home from "@/content/home";
import * as faqs from "@/content/faqs";
import * as services from "@/content/services";
import { GULF } from "@/content/gulf";
import { privacyPage } from "@/content/privacy";

/**
 * شجرة محتوى الموقع القابلة للتحرير من لوحة الإدارة (CMS).
 * القيم هنا هي الافتراضية (نفس نصوص الموقع الحالية)، وأي تعديل يُحفظ كفروقات فوقها.
 */
const uiDefaults = {
  common: {
    whatsappCta: "اكتبي لي على واتساب",
    chatCta: "احكي لي هنا بهدوء",
    backHome: "العودة إلى الموقع",
    detailsLabel: "التفاصيل",
    otherServicesLabel: "أقسام أخرى قد تبحثين عنها",
  },
  hub: {
    topic: "الخدمات",
    chips: ["ما أعرف أي قسم يناسبني وأبي أحكي", "كم تكلفة الجلسة وكم تستغرق؟", "كيف تتم الجلسة وهل هي سرّية؟"],
    metaTitle: "كل الأقسام | نهلى آل شامان",
    metaDescription:
      "فك السحر والعين، الصلح بين الزوجين، عودة المودّة، رجوع الزوج، تيسير الزواج، الرقية والتحصين. مجلس خاص للنساء بهدوء وسرّية على واتساب، بلا وعود ولا ضغط.",
  },
  landing: {
    recognizeEyebrow: "اعرفي نفسكِ",
    recognizeTitle: "هل تجدين نفسكِ هنا؟",
    pathEyebrow: "الطريق",
    pathTitle: "كيف نرافقكِ",
    otherEyebrow: "أبواب أخرى",
    privacyNote: "أردّ عليكِ هنا بصوت أمينة، ثم نكمل بخصوصية على واتساب متى ما حبّيتِ. بلا ضغط ولا وعود.",
    countryNote: "أمينة تردّ عليكِ فوراً هنا، ثم نكمل بخصوصية على واتساب مع الشيخة نهلى متى ما حبّيتِ. بلا ضغط ولا وعود.",
  },
  country: {
    note: "أمينة، مساعدتي الذكية، تردّ عليكِ فوراً هنا؛ وتكملين معي بنفسي على واتساب متى ما حبّيتِ.",
    pillarsLabel: "وعود المجلس",
    pillars: ["للنساء فقط", "بسرّية تامة", "بلا وعود ولا ضغط"],
  },
  privacy: {
    eyebrow: "الخصوصية",
    updatedLabel: "آخر تحديث",
  },
};

export type SiteContent = {
  home: typeof home;
  faqs: typeof faqs;
  services: {
    index: Omit<typeof services.servicesIndex, "brand">;
    groups: typeof services.GROUPS;
    landings: typeof services.landings;
  };
  gulf: typeof GULF;
  privacy: typeof privacyPage;
  ui: typeof uiDefaults;
};

export function cloneContent<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export const SITE_CONTENT_DEFAULTS: SiteContent = cloneContent({
  home,
  faqs,
  services: {
    index: {
      title: services.servicesIndex.title,
      heading: services.servicesIndex.heading,
      lead: services.servicesIndex.lead,
    },
    groups: services.GROUPS,
    landings: services.landings,
  },
  gulf: GULF,
  privacy: privacyPage,
  ui: uiDefaults,
});

/** هل المسار حقل ثابت (معرّف تقني) لا يجب تحريره كنص؟ */
export function isLockedPath(path: string): boolean {
  return /(^|\.)(slug|key|brand)$/.test(path);
}

/** أقسام محرّر المحتوى في لوحة الإدارة. */
export const CMS_GROUPS: Record<string, string> = {
  "home.hero": "الواجهة الأولى (Hero)",
  "home.story": "قصة المجلس",
  "home.recognition": "قسم التعاطف",
  "home.valueProps": "لماذا مجلس نهلى",
  "home.servicesIntro": "مقدمة الخدمات",
  "home.serviceDoors": "أبواب الخدمات",
  "home.about": "عن الشيخة",
  "home.method": "كيف نبدأ",
  "home.principles": "المبادئ: ما نفعله وما لا نفعله",
  "home.privacy": "الخصوصية",
  "home.finalCta": "الدعوة الختامية",
  "home.footerLinks": "روابط التذييل",
  "home.assistant": "نصوص أمينة الاحتياطية",
  "faqs.homeFaq": "الأسئلة الشائعة",
  "faqs.prepare": "تجهيز الرسالة",
  "services.index": "صفحة كل الأقسام",
  "services.groups": "تصنيفات الأقسام",
  "gulf.k": "صفحة الكويت",
  "gulf.q": "صفحة قطر",
  "gulf.u": "صفحة الإمارات",
  privacy: "صفحة الخصوصية",
  "ui.common": "أزرار وعبارات مشتركة",
  "ui.hub": "نصوص مركز الخدمات",
  "ui.landing": "عناوين صفحات الخدمات",
  "ui.country": "نصوص صفحات الدول",
  "ui.privacy": "نصوص صفحة الخصوصية",
};

/** تسمية مجموعة داخل المحرّر (تدعم مجموعات الأبواب الفردية). */
export function groupLabel(group: string, content: SiteContent): string {
  const landing = /^services\.landings\.(\d+)$/.exec(group);
  if (landing) {
    const item = content.services.landings[Number(landing[1])] as { eyebrow?: string; title?: string } | undefined;
    return `باب: ${item?.eyebrow ? `${item.eyebrow} — ` : ""}${item?.title ?? group}`;
  }
  return CMS_GROUPS[group] ?? group;
}

export const LANDING_FIELD_LABELS: Record<string, string> = {
  title: "العنوان",
  eyebrow: "العنوان الصغير",
  lead: "المقدمة",
  metaTitle: "عنوان محرك البحث (SEO)",
  metaDescription: "وصف محرك البحث (SEO)",
  group: "التصنيف",
  recognize: "هل تجدين نفسكِ هنا؟",
  help: "خطوات الطريق",
  faq: "الأسئلة الشائعة",
  chips: "الاقتراحات الجاهزة",
  areas: "المناطق المخدومة",
};

/** دمج تعديلات الـ CMS فوق النصوص الافتراضية (آمنة لأي حقل ناقص). */
export function mergeContent<T>(base: T, override: unknown): T {
  if (typeof base === "string") {
    return (typeof override === "string" ? override : base) as T;
  }
  if (Array.isArray(base)) {
    if (!Array.isArray(override)) return base;
    return base.map((item, i) => mergeContent(item, override[i])) as T;
  }
  if (base && typeof base === "object") {
    if (!override || typeof override !== "object" || Array.isArray(override)) return base;
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(base as Record<string, unknown>)) {
      out[key] = mergeContent(val, (override as Record<string, unknown>)[key]);
    }
    return out as T;
  }
  return base;
}

/** استخراج الفروقات فقط (ما تغيّر عن الافتراضي) لتخزينها في قاعدة البيانات. */
export function diffContent(base: unknown, current: unknown): unknown {
  if (typeof base === "string") {
    return current !== base ? current : undefined;
  }
  if (Array.isArray(base) && Array.isArray(current)) {
    const arr = base.map((item, i) => diffContent(item, current[i]));
    return arr.some((x) => x !== undefined) ? arr : undefined;
  }
  if (base && typeof base === "object" && current && typeof current === "object" && !Array.isArray(base) && !Array.isArray(current)) {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(base as Record<string, unknown>)) {
      const d = diffContent((base as Record<string, unknown>)[key], (current as Record<string, unknown>)[key]);
      if (d !== undefined) out[key] = d;
    }
    return Object.keys(out).length ? out : undefined;
  }
  return current !== base ? current : undefined;
}

export type ContentLeaf = { path: string; value: string };

/** كل النصوص القابلة للتحرير مع مسارها (مثل home.hero.title). */
export function flattenContent(node: unknown, prefix = ""): ContentLeaf[] {
  if (typeof node === "string") return isLockedPath(prefix) ? [] : [{ path: prefix, value: node }];
  if (Array.isArray(node)) {
    return node.flatMap((item, i) => flattenContent(item, prefix ? `${prefix}.${i}` : String(i)));
  }
  if (node && typeof node === "object") {
    return Object.entries(node as Record<string, unknown>).flatMap(([k, v]) => flattenContent(v, prefix ? `${prefix}.${k}` : k));
  }
  return [];
}

/** قراءة قيمة من مسار نقطي مع دعم الفهارس الرقمية للمصفوفات. */
export function getByPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc === null || acc === undefined) return undefined;
    if (Array.isArray(acc)) return acc[Number(key)];
    if (typeof acc === "object") return (acc as Record<string, unknown>)[key];
    return undefined;
  }, obj);
}

/** إرجاع نسخة جديدة بعد تعيين قيمة في مسار نقطي. */
export function setByPath<T>(obj: T, path: string, value: string): T {
  const keys = path.split(".");
  const root = cloneContent(obj) as unknown;
  let cur: unknown = root;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i];
    cur = Array.isArray(cur) ? cur[Number(k)] : (cur as Record<string, unknown>)[k];
  }
  const last = keys[keys.length - 1];
  if (Array.isArray(cur)) cur[Number(last)] = value;
  else if (cur && typeof cur === "object") (cur as Record<string, unknown>)[last] = value;
  return root as T;
}
