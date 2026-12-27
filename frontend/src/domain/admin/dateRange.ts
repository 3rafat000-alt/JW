/** نطاق التاريخ العام للّوحة (على نمط Google Ads): قوائم جاهزة + نطاق مخصص + مقارنة بالفترة السابقة.
 *  يدعم فترات بالساعات (آخر ساعة / آخر 12 ساعة) عبر fromAt/toAt بصيغة ISO. */
export type RangeKey =
  | "last_hour" | "last_12h" | "today" | "yesterday" | "this_week" | "last7" | "last_week" | "last14"
  | "this_month" | "last30" | "last_month" | "last90" | "custom";
export type Range = { key: RangeKey; from: string; to: string; fromAt?: string; toAt?: string; compare: boolean };
export type ResolvedRange = { from: string; to: string; fromAt?: string; toAt?: string };

export const PRESETS: { key: Exclude<RangeKey, "custom">; label: string }[] = [
  { key: "last_hour", label: "آخر ساعة" },
  { key: "last_12h", label: "آخر 12 ساعة" },
  { key: "today", label: "اليوم" },
  { key: "yesterday", label: "أمس" },
  { key: "this_week", label: "هذا الأسبوع (من السبت)" },
  { key: "last7", label: "آخر 7 أيام" },
  { key: "last_week", label: "الأسبوع الماضي (السبت – الجمعة)" },
  { key: "last14", label: "آخر 14 يوماً" },
  { key: "this_month", label: "هذا الشهر" },
  { key: "last30", label: "آخر 30 يوماً" },
  { key: "last_month", label: "الشهر الماضي" },
  { key: "last90", label: "آخر 90 يوماً" },
];

/** القوائم التي تظهر في شريط الاختيار السريع فوق الصفحات. */
export const QUICK_KEYS: Exclude<RangeKey, "custom">[] = ["last_hour", "last_12h", "today", "yesterday", "last7", "last30"];

const DAY = 86_400_000;
const HOUR = 3_600_000;
const pad = (n: number) => String(n).padStart(2, "0");

export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function parse(s: string): Date { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** الأسبوع يبدأ السبت. */
const weekStart = (d: Date) => addDays(d, -((d.getDay() + 1) % 7));
export const spanDays = (from: string, to: string) => Math.round((parse(to).getTime() - parse(from).getTime()) / DAY) + 1;

export function resolve(key: Exclude<RangeKey, "custom">, now = new Date()): ResolvedRange {
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  switch (key) {
    case "last_hour": {
      const f = new Date(now.getTime() - HOUR);
      return { from: iso(f), to: iso(now), fromAt: f.toISOString(), toAt: now.toISOString() };
    }
    case "last_12h": {
      const f = new Date(now.getTime() - 12 * HOUR);
      return { from: iso(f), to: iso(now), fromAt: f.toISOString(), toAt: now.toISOString() };
    }
    case "today": return { from: iso(t), to: iso(t) };
    case "yesterday": return { from: iso(addDays(t, -1)), to: iso(addDays(t, -1)) };
    case "this_week": return { from: iso(weekStart(t)), to: iso(t) };
    case "last7": return { from: iso(addDays(t, -6)), to: iso(t) };
    case "last_week": { const s = addDays(weekStart(t), -7); return { from: iso(s), to: iso(addDays(s, 6)) }; }
    case "last14": return { from: iso(addDays(t, -13)), to: iso(t) };
    case "this_month": return { from: iso(new Date(t.getFullYear(), t.getMonth(), 1)), to: iso(t) };
    case "last30": return { from: iso(addDays(t, -29)), to: iso(t) };
    case "last_month": return { from: iso(new Date(t.getFullYear(), t.getMonth() - 1, 1)), to: iso(new Date(t.getFullYear(), t.getMonth(), 0)) };
    case "last90": return { from: iso(addDays(t, -89)), to: iso(t) };
  }
}

export function preset(key: Exclude<RangeKey, "custom">, compare = false): Range {
  return { key, ...resolve(key), compare };
}

/** الفترة السابقة بالطول نفسه وتنتهي قبل بداية الحالية مباشرة. */
export function previous(r: { from: string; to: string; fromAt?: string; toAt?: string }): ResolvedRange {
  if (r.fromAt && r.toAt) {
    const f = new Date(r.fromAt).getTime();
    const t = new Date(r.toAt).getTime();
    const len = Math.max(HOUR, t - f);
    const pf = new Date(f - len);
    const pt = new Date(f);
    return { from: iso(pf), to: iso(pt), fromAt: pf.toISOString(), toAt: pt.toISOString() };
  }
  const len = spanDays(r.from, r.to);
  const to = addDays(parse(r.from), -1);
  return { from: iso(addDays(to, -(len - 1))), to: iso(to) };
}

const dateFmt = new Intl.DateTimeFormat("ar-u-nu-latn", { day: "numeric", month: "short", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat("ar-u-nu-latn", { hour: "2-digit", minute: "2-digit" });
export const fmtDay = (s: string) => dateFmt.format(parse(s));
export function fmtRange(r: { from: string; to: string; fromAt?: string; toAt?: string }): string {
  if (r.fromAt && r.toAt) {
    return `${dateFmt.format(new Date(r.fromAt))} · ${timeFmt.format(new Date(r.fromAt))} – ${timeFmt.format(new Date(r.toAt))}`;
  }
  return r.from === r.to ? fmtDay(r.from) : `${fmtDay(r.from)} – ${fmtDay(r.to)}`;
}
export function labelOf(r: Range): string {
  return r.key === "custom" ? "نطاق مخصص" : PRESETS.find((p) => p.key === r.key)?.label.replace(/ \(.*\)$/, "") ?? "";
}

const KEY = "jw_range";
export const DEFAULT_RANGE: Range = preset("last30");

export function loadRange(): Range {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Range> | null;
    if (!raw) return DEFAULT_RANGE;
    if (raw.key && raw.key !== "custom" && PRESETS.some((p) => p.key === raw.key)) return preset(raw.key, !!raw.compare); // القوائم الجاهزة تُعاد حسابها على اللحظة الحالية
    if (raw.key === "custom" && raw.from && raw.to && /^\d{4}-\d{2}-\d{2}$/.test(raw.from) && /^\d{4}-\d{2}-\d{2}$/.test(raw.to)) {
      return { key: "custom", from: raw.from, to: raw.to, compare: !!raw.compare };
    }
  } catch { /* تجاهل */ }
  return DEFAULT_RANGE;
}

export function saveRange(r: Range) {
  try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* ignore */ }
}
