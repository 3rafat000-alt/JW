"use client";
import { del, post } from "@/infrastructure/admin/AdminHttpClient";

export const PUSH_CATEGORIES = [
  { key: "visits", label: "كل زيارة جديدة للموقع", hint: "بلد الزائر ومصدره. عند الازدحام تُجمَّع في إشعار واحد." },
  { key: "messages", label: "رسالة واتساب جديدة من عميلة", hint: "مرة كل 10 دقائق كحدٍّ أقصى لكل محادثة." },
  { key: "bookings", label: "استشارة جاهزة للتثبيت", hint: "حين توافق العميلة على الحجز." },
  { key: "payments", label: "دفعة جديدة", hint: "حين تسجّلين أول دفعة." },
  { key: "ads", label: "اقتراحات وكيل الإعلانات", hint: "عند وصول اقتراحات جديدة تحتاج قبولك." },
  { key: "crisis", label: "تنبيه أمان عاجل", hint: "عبارات تستدعي تواصلاً بشرياً فوراً. يبقى ظاهراً حتى تفتحيه." },
] as const;
export type PushPrefs = Record<(typeof PUSH_CATEGORIES)[number]["key"], boolean>;
export const DEFAULT_PREFS: PushPrefs = { visits: true, messages: true, bookings: true, payments: true, ads: true, crisis: true };

const PREFS_KEY = "jw_push_prefs";

export function loadPrefs(): PushPrefs {
  try { return { ...DEFAULT_PREFS, ...(JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") as Partial<PushPrefs>) }; } catch { return DEFAULT_PREFS; }
}
export function savePrefs(p: PushPrefs) {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch { /* ignore */ }
}

export function pushSupported(): boolean {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export function registerAdminSW() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return Promise.resolve(null);
  return navigator.serviceWorker.register("/admin/sw.js", { scope: "/admin" }).catch(() => null);
}

function toKey(b64: string): Uint8Array {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration("/admin");
  return reg ? reg.pushManager.getSubscription() : null;
}

export async function enablePush(publicKey: string, prefs: PushPrefs): Promise<void> {
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("لم يُسمح بالإشعارات في المتصفح. فعّليها من إعدادات الموقع ثم أعيدي المحاولة.");
  const reg = (await registerAdminSW()) ?? (await navigator.serviceWorker.ready);
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription())
    ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(publicKey) as BufferSource }));
  const j = sub.toJSON();
  await post("/admin/push/subscribe", { endpoint: j.endpoint, keys: j.keys, prefs });
}

export async function disablePush(): Promise<void> {
  const sub = await currentSubscription();
  if (!sub) return;
  const endpoint = sub.endpoint;
  await sub.unsubscribe();
  await del("/admin/push/subscribe", { endpoint }).catch(() => {});
}
