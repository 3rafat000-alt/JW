import type { StoragePort } from "@/domain/ports/StoragePort";

export type VisitorProfile = {
  firstName?: string;
  nationality?: string;
  gender?: string;
  at: string;
};

const PROFILE_KEY = "jw_profile";
const MAX_LEN = 60;
const MAX_NAME_LEN = 40;

/** قائمة اقتراحات للجنسية فقط (حقل حر — تقدر الزائرة تكتب أي جنسية). */
export const NATIONALITY_SUGGESTIONS = [
  "سعودية", "كويتية", "إماراتية", "قطرية", "بحرينية", "عُمانية", "يمنية",
  "عراقية", "سورية", "لبنانية", "فلسطينية", "أردنية", "مصرية", "سودانية",
  "ليبية", "تونسية", "جزائرية", "مغربية", "موريتانية", "صومالية", "جيبوتية", "قمرية",
];

export const GENDER_LABELS: Record<string, string> = {
  female: "أنثى",
  male: "ذكر",
};

/**
 * حفظ اختيار الزائرة الاختياري (الجنسية والجنس) في متصفحها فقط، مع الإحداثيات التقريبية،
 * لتُرسل للإدارة عند مشاركتها للموقع فقط — ولا تُكتب أبداً داخل رسالة واتساب.
 */
export class VisitorProfileStore {
  constructor(private readonly storage: StoragePort) {}

  get(): VisitorProfile | null {
    const raw = this.storage.get(PROFILE_KEY);
    if (!raw) return null;
    try {
      const p = JSON.parse(raw) as VisitorProfile;
      const firstName = typeof p.firstName === "string" ? p.firstName.trim().slice(0, MAX_NAME_LEN) : "";
      const nationality = typeof p.nationality === "string" ? p.nationality.trim().slice(0, MAX_LEN) : "";
      const gender = p.gender === "female" || p.gender === "male" ? p.gender : "";
      if (!firstName && !nationality && !gender) return null;
      return {
        ...(firstName ? { firstName } : {}),
        ...(nationality ? { nationality } : {}),
        ...(gender ? { gender } : {}),
        at: String(p.at || new Date().toISOString()),
      };
    } catch {
      return null;
    }
  }

  save(input: { firstName?: string; nationality?: string; gender?: string }): VisitorProfile {
    const firstName = (input.firstName ?? "").trim().slice(0, MAX_NAME_LEN);
    const nationality = (input.nationality ?? "").trim().slice(0, MAX_LEN);
    const gender = input.gender === "female" || input.gender === "male" ? input.gender : "";
    const stored: VisitorProfile = {
      ...(firstName ? { firstName } : {}),
      ...(nationality ? { nationality } : {}),
      ...(gender ? { gender } : {}),
      at: new Date().toISOString(),
    };
    this.storage.set(PROFILE_KEY, JSON.stringify(stored));
    return stored;
  }

  clear(): void {
    this.storage.remove(PROFILE_KEY);
  }
}
