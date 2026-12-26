import type { ConversationEvent, ConversationItem, ConvStatus, ConversionType, KnowledgeCategory, LeadStage } from "@/domain/admin/types";

/* ——— تسميات عربية مشتركة ——— */
export const STAGE_LABEL: Record<LeadStage, string> = {
  new: "جديدة",
  engaged: "متفاعلة",
  qualified: "مؤهَّلة",
  handed_off: "حُوِّلت لواتساب",
  booked: "حجزت جلسة",
  closed: "مغلقة",
  lost: "انقطعت",
};

export const STATUS_LABEL: Record<ConvStatus, string> = {
  open: "مفتوحة",
  waiting: "بانتظار الرد",
  closed: "مغلقة",
};

export const CONVERSION_LABEL: Record<ConversionType, string> = {
  chat_started: "بدأت محادثة",
  qualified_lead: "عميلة مؤهَّلة",
  whatsapp_click: "نقرة واتساب (send_whatsapp)",
  whatsapp_conversation: "وصلت رسالتها (accept_whatsapp)",
  booking_requested: "طلبت حجزاً (booking_request)",
  booked: "أول دفعة (one_payment)",
  paid_customer: "زبونة دافعة — إجمالي المدفوع (money_all)",
};

export const CATEGORY_LABEL: Record<KnowledgeCategory, string> = {
  service: "خدمة",
  price: "سعر",
  faq: "سؤال شائع",
  policy: "سياسة",
  style: "أسلوب كلام",
  script: "سيناريو رد",
};

/** تسميات أحداث المحادثة القادمة من الخادم (TrackName في الواجهة + TrackingService::EVENTS في Laravel). */
export const EVENT_LABEL: Record<string, string> = {
  page_view: "زيارة صفحة",
  cta_click: "نقر زر",
  whatsapp_click: "نقر زر واتساب",
  chat_open: "فتح المحادثة",
  chat_started: "بدأت المحادثة",
  scroll_depth: "عمق التصفح",
  whatsapp_handoff: "انتقال إلى واتساب",
  booking_ready: "جاهزة للحجز",
  generate_lead: "عميلة مهتمة",
  consent_granted: "وافقت على القياس",
  consent_denied: "رفضت القياس",
  geolocation: "السماح بقراءة الموقع الجغرافي",
  whatsapp_received: "وصلت الرسالة إلى واتساب",
  session_started: "بدأت الجلسة",
  message_received: "وصلت رسالة",
};

export const eventLabel = (key: string | undefined): string => (key ? (EVENT_LABEL[key] ?? key) : "—");

/** عنوان مقروء لحدث المحادثة (يفهم أيضًا الأحداث ذات المعطيات مثل السماح بالموقع). */
export function eventTitle(e: ConversationEvent): string {
  const key = e.type ?? e.event ?? "";
  const p = (e.params ?? {}) as Record<string, unknown>;
  if (key === "cta_click" && p.target === "geolocation") return "السماح بقراءة الموقع الجغرافي";
  if (key === "geolocation" && p.source === "visit_prompt") return "السماح بقراءة الموقع الجغرافي (نافذة الزيارة)";
  if (key === "scroll_depth") return "التمرير في الصفحة";
  if (key === "cta_click" && p.target) return `نقر زر (${p.target})`;
  return eventLabel(key);
}

/** استخراج إحداثيات الموقع الجغرافي من معطيات حدث «السماح بقراءة الموقع». */
export function eventLocation(e: ConversationEvent): { lat: number; lng: number; accuracy?: number } | null {
  const p = (e.params ?? {}) as Record<string, unknown>;
  if (p.geo_lat == null || p.geo_lng == null) return null;
  const lat = Number(p.geo_lat);
  const lng = Number(p.geo_lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const accuracy = p.geo_accuracy != null ? Number(p.geo_accuracy) : undefined;
  return { lat, lng, accuracy: accuracy != null && Number.isFinite(accuracy) ? accuracy : undefined };
}

/** ملخص قصير لمعطيات الحدث (المصدر/الكلمة/نسبة التمرير). */
export function eventSummary(e: ConversationEvent): string | null {
  const p = (e.params ?? {}) as Record<string, unknown>;
  const bits: string[] = [];
  if (p.page_path) bits.push(String(p.page_path));
  if (p.utm_source) bits.push(`المصدر: ${String(p.utm_source)}`);
  if (p.utm_term) bits.push(`الكلمة: ${String(p.utm_term)}`);
  if (p.utm_campaign) bits.push(`الحملة: ${String(p.utm_campaign)}`);
  if (p.source && p.target !== "geolocation") bits.push(`الزر: ${String(p.source)}`);
  if (p.percent != null) bits.push(`${String(p.percent)}%`);
  if (p.consultation_id) bits.push(`رقم الاستشارة: ${String(p.consultation_id)}`);
  return bits.length ? bits.join(" · ") : null;
}

/** اسم العرض: الاسم، أو «زبونة واتساب» لمن رقمها مخفي (LID)، أو الرقم. */
export const contactTitle = (c: Pick<ConversationItem, "contact_name" | "contact_phone" | "contact_is_lid" | "ref_code">) =>
  c.contact_name ||
  (c.contact_is_lid ? `زبونة واتساب …${(c.contact_phone ?? "").slice(-4)}` : c.contact_phone ? `+${c.contact_phone}` : `زائرة ${c.ref_code}`);

const nf = new Intl.NumberFormat("en-US");
export const num = (n: number | null | undefined) => nf.format(n ?? 0);

export function fmtDate(iso: string | null | undefined, withTime = true) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-u-nu-latn", {
    day: "numeric",
    month: "short",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(d);
}

export function fmtAgo(iso: string | null | undefined) {
  if (!iso) return "";
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "الآن";
  if (s < 3600) return `منذ ${Math.floor(s / 60)} د`;
  if (s < 86400) return `منذ ${Math.floor(s / 3600)} س`;
  return fmtDate(iso, false);
}
