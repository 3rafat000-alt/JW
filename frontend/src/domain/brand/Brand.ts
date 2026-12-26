export type Brand = {
  name: string;
  tagline: string;
  consultantName: string;
  consultantTitle: string;
  assistantFallbackName: string;
  disclaimer: string;
};

export const BRAND: Brand = {
  name: "نهلى آل شامان",
  tagline: "مجلس خاص للإصغاء والإرشاد",
  consultantName: "الشيخة نهلى آل شامان",
  consultantTitle: "استشارة روحانية للنساء — رقية شرعية وسرّية تامة",
  assistantFallbackName: "أمينة",
  disclaimer:
    "المحتوى والجلسات استشارية وروحانية وتوعوية، وهي ليست تشخيصاً ولا علاجاً ولا بديلاً عن الطبيب أو المختص النفسي أو المحامي. لا نضمن أي نتيجة. إن كنتِ في خطر أو تفكرين بإيذاء نفسك، فتواصلي فوراً مع خدمات الطوارئ أو مختص.",
};

/** اسم المساعدة للعرض: أول كلمة قبل الأقواس («أمينة (المساعدة الذكية…)» ← «أمينة») */
export function assistantDisplayName(raw?: string | null): string {
  const name = (raw ?? "").split("(")[0].trim();
  return name || BRAND.assistantFallbackName;
}
