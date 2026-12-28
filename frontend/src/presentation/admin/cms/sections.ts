/**
 * خريطة محتوى الموقع في لوحة التحكم: كل صفحة في الموقع لها محرّر خاص بها هنا.
 * `path` مسار نقطي داخل شجرة SiteContent (frontend/src/content/siteDefaults.ts).
 */
export type CmsSectionDef = {
  id: string;
  title: string;
  description: string;
  path: string;
};

export type CmsPageDef = {
  id: string;
  href: string;
  title: string;
  eyebrow: string;
  subtitle: string;
  liveUrl: string | null;
  sections: CmsSectionDef[];
};

export const SITE_HOME_PAGE: CmsPageDef = {
  id: "home",
  href: "/admin/site/home",
  title: "الصفحة الرئيسية",
  eyebrow: "الموقع والمحتوى · الرئيسية",
  subtitle: "كل نصوص الصفحة الأولى: من أول سطر يراه الزائر حتى الدعوة الختامية والتذييل.",
  liveUrl: "/",
  sections: [
    { id: "hero", title: "الواجهة الأولى", description: "العنوان الكبير والمقدمة وزران البداية في أعلى الصفحة.", path: "home.hero" },
    { id: "story", title: "قصة المجلس", description: "حكاية الشيخة نهلى واقتباسها وتوقيعها في الصفحة الرئيسية.", path: "home.story" },
    { id: "recognition", title: "قسم التعاطف", description: "«هل تجدين نفسكِ هنا؟» — العبارات التي تلمس وجع الزائرة.", path: "home.recognition" },
    { id: "valueProps", title: "لماذا مجلس نهلى", description: "بطاقات التميّز: ما الذي يقدّمه المجلس فعلاً.", path: "home.valueProps" },
    { id: "servicesIntro", title: "مقدمة الخدمات", description: "عنوان قسم أبواب الخدمات ورابط «كل الأقسام».", path: "home.servicesIntro" },
    { id: "serviceDoors", title: "أبواب الخدمات في الرئيسية", description: "بطاقات الأبواب المعروضة في الرئيسية (عنوان ووصف كل باب).", path: "home.serviceDoors" },
    { id: "about", title: "عن الشيخة", description: "نبذة التعريف بالشيخة نهلى في الصفحة الرئيسية.", path: "home.about" },
    { id: "method", title: "كيف نبدأ", description: "خطوات الطريق مع الزائرة من أول رسالة.", path: "home.method" },
    { id: "principles", title: "المبادئ: ما نفعله وما لا نفعله", description: "قائمتا الصدق وما يلتزم به المجلس وما يتجنّبه.", path: "home.principles" },
    { id: "privacy", title: "الخصوصية", description: "نص قسم الخصوصية المختصر في الرئيسية.", path: "home.privacy" },
    { id: "finalCta", title: "الدعوة الختامية", description: "آخر قسم قبل التذييل: الدعوة الهادئة للبدء.", path: "home.finalCta" },
    { id: "footerLinks", title: "روابط التذييل", description: "عناوين روابط أسفل الموقع ووجهاتها.", path: "home.footerLinks" },
    { id: "assistant", title: "نصوص أمينة الاحتياطية", description: "نصوص بديلة تظهر عند الاقتباس من المعرفة أو الحاجة.", path: "home.assistant" },
  ],
};

export const SITE_SERVICES_PAGE: CmsPageDef = {
  id: "services",
  href: "/admin/site/services",
  title: "الأقسام والخدمات",
  eyebrow: "الموقع والمحتوى · الأقسام",
  subtitle: "صفحة كل الأقسام، تصنيفاتها، وكل باب على حدة بعنوانه وخطواته وأسئلته ووصف محرك البحث.",
  liveUrl: "/s",
  sections: [
    { id: "index", title: "صفحة كل الأقسام", description: "عنوان ووصف صفحة فهرس الأقسام.", path: "services.index" },
    { id: "groups", title: "تصنيفات الأقسام", description: "مجموعات الأبواب كما تظهر في الفهرس.", path: "services.groups" },
    { id: "landings", title: "أبواب الخدمات (صفحات الهبوط)", description: "كل باب صفحة مستقلة: العنوان، هل تجدين نفسكِ هنا، الطريق، الأسئلة، ووصف محرك البحث. عدد الأبواب ثابت.", path: "services.landings" },
  ],
};

export const SITE_FAQS_PAGE: CmsPageDef = {
  id: "faqs",
  href: "/admin/site/faqs",
  title: "الأسئلة الشائعة",
  eyebrow: "الموقع والمحتوى · الأسئلة",
  subtitle: "الأسئلة والأجوبة في الرئيسية، ونص «تجهيز الرسالة» الذي يساعد الزائرة على كتابة أول رسالة.",
  liveUrl: "/",
  sections: [
    { id: "homeFaq", title: "الأسئلة في الرئيسية", description: "سؤال وجواب كل بطاقة سؤال شائع.", path: "faqs.homeFaq" },
    { id: "prepare", title: "تجهيز الرسالة", description: "الإرشادات التي تساعد الزائرة على تجهيز رسالتها الأولى.", path: "faqs.prepare" },
  ],
};

export const SITE_COUNTRIES_PAGE: CmsPageDef = {
  id: "countries",
  href: "/admin/site/countries",
  title: "صفحات الدول",
  eyebrow: "الموقع والمحتوى · الدول",
  subtitle: "الكويت وقطر والإمارات: لكل دولة لهجتها وعنوانها ومناطقها واقتراحاتها الجاهزة.",
  liveUrl: "/k",
  sections: [
    { id: "k", title: "صفحة الكويت", description: "نصوص صفحة الكويت كاملة بلهجتها المحلية.", path: "gulf.k" },
    { id: "q", title: "صفحة قطر", description: "نصوص صفحة قطر كاملة بلهجتها المحلية.", path: "gulf.q" },
    { id: "u", title: "صفحة الإمارات", description: "نصوص صفحة الإمارات كاملة بلهجتها المحلية.", path: "gulf.u" },
    { id: "countryUi", title: "نصوص مشتركة للدول", description: "ملاحظة الدول وعنوان «وعود المجلس» المشتركة بين الصفحات الثلاث.", path: "ui.country" },
  ],
};

export const SITE_LEGAL_PAGE: CmsPageDef = {
  id: "legal",
  href: "/admin/site/legal",
  title: "الخصوصية والعبارات المشتركة",
  eyebrow: "الموقع والمحتوى · الخصوصية",
  subtitle: "صفحة الخصوصية كاملة، ونصوص الأزرار والعناوين المشتركة في كل الموقع.",
  liveUrl: "/privacy",
  sections: [
    { id: "privacy", title: "صفحة الخصوصية", description: "كل أقسام صفحة الخصوصية وفقرةً فقرة.", path: "privacy" },
    { id: "common", title: "أزرار وعبارات مشتركة", description: "نصوص أزرار واتساب والمحادثة والروابط الثابتة في الموقع.", path: "ui.common" },
    { id: "hub", title: "نصوص مركز الأقسام", description: "اقتراحات المحادثة الجاهزة وعنوان بحث صفحة الأقسام.", path: "ui.hub" },
    { id: "landingUi", title: "عناوين صفحات الخدمات", description: "عناوين الأقسام الداخلية المشتركة في صفحات الأبواب.", path: "ui.landing" },
    { id: "privacyUi", title: "نصوص صفحة الخصوصية", description: "عنوان القسم الصغير وتسمية تاريخ التحديث.", path: "ui.privacy" },
  ],
};

export const SITE_PAGES: CmsPageDef[] = [
  SITE_HOME_PAGE,
  SITE_SERVICES_PAGE,
  SITE_FAQS_PAGE,
  SITE_COUNTRIES_PAGE,
  SITE_LEGAL_PAGE,
];

/** كل أقسام المحتوى مع الصفحة التي تنتمي إليها (لنظرة عامة وقائمة التعديلات). */
export const ALL_CMS_SECTIONS: (CmsSectionDef & { page: CmsPageDef })[] = SITE_PAGES.flatMap((page) =>
  page.sections.map((section) => ({ ...section, page })),
);
