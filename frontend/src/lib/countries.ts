const names = typeof Intl !== "undefined" && "DisplayNames" in Intl ? new Intl.DisplayNames(["ar"], { type: "region" }) : null;

export function countryName(cc: string | null): string {
  if (!cc) return "بلد غير معروف";
  try { return names?.of(cc.toUpperCase()) ?? cc; } catch { return cc; }
}

/** صورة العلم (إيموجي الأعلام لا يظهر على ويندوز): مصدر flagcdn، مع ضعف الدقة للشاشات الحادّة. */
export function flagSrc(cc: string, w: 20 | 40 | 80 = 40): string {
  return `https://flagcdn.com/w${w}/${cc.toLowerCase()}.png`;
}

export function pathLabel(path: string): string {
  if (path === "/" || path === "") return "الصفحة الرئيسية";
  if (path.startsWith("/privacy")) return "سياسة الخصوصية";
  return path;
}

export function duration(seconds: number): string {
  if (seconds < 45) return "الآن";
  const m = Math.round(seconds / 60);
  return m < 60 ? `منذ ${m} د` : `منذ ${Math.floor(m / 60)} س`;
}
