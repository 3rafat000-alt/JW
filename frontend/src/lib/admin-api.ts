/* عميل API للوحة التحكم — العقد في docs/API.md */
import { mockRequest } from "./admin-mock";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
export const MOCK = process.env.NEXT_PUBLIC_MOCK === "1";
const TOKEN_KEY = "jw_admin_token";

export type Role = "user" | "assistant" | "owner";
export type LeadStage = "new" | "engaged" | "qualified" | "handed_off" | "booked" | "closed" | "lost";
export type ConvStatus = "open" | "waiting" | "closed";
export type Channel = "web" | "whatsapp";
export type ConversionType = "chat_started" | "qualified_lead" | "whatsapp_click" | "whatsapp_conversation" | "booking_requested" | "booked" | "paid_customer";
export type KnowledgeCategory = "service" | "price" | "faq" | "policy" | "style" | "script";

export interface AdminUser { id: number; name: string; email: string }
export interface Stats {
  totals: {
    sessions: number; conversations: number; whatsapp_clicks: number;
    handoffs: number; qualified: number; whatsapp_conversations: number;
  };
  by_day: { date: string; sessions: number; conversations: number; handoffs: number; clicks: number }[];
  by_source: { source: string; campaign: string; sessions: number; handoffs: number }[];
}
export interface AssistantSettings {
  name: string; persona_prompt: string; tone: string; greeting: string;
  rules: string[]; forbidden_topics: string; model: string; temperature: number;
  max_reply_chars: number; handoff_after_messages: number; auto_reply_enabled: boolean;
  whatsapp_number: string; whatsapp_prefill: string; disclosure: string;
}
export interface KnowledgeDoc {
  id: number; title: string; category: KnowledgeCategory; content: string;
  is_active: boolean; chunks_count: number; updated_at: string;
}
export interface Message { id: number; role: Role; content: string; created_at: string }
export interface ConversationItem {
  id: number; channel: Channel; status: ConvStatus; lead_stage: LeadStage;
  contact_name: string | null; contact_phone: string | null;
  last_message_preview: string; last_message_at: string; unread: number;
  human_controlled: boolean; ref_code: string;
  tags: string[]; paid_total: number; created_at: string | null; contact_is_lid?: boolean;
}
/** اسم العرض: الاسم، أو «زبونة واتساب» لمن رقمها مخفي (LID)، أو الرقم. */
export const contactTitle = (c: Pick<ConversationItem, "contact_name" | "contact_phone" | "contact_is_lid" | "ref_code">) =>
  c.contact_name || (c.contact_is_lid ? `زبونة واتساب …${(c.contact_phone ?? "").slice(-4)}` : c.contact_phone ? `+${c.contact_phone}` : `زائرة ${c.ref_code}`);
export interface Attribution {
  source?: string | null; medium?: string | null; campaign?: string | null; term?: string | null;
  content?: string | null; gclid?: string | null; landing_url?: string | null; referrer?: string | null;
}
export interface ConversationEvent { id?: number; type?: string; event?: string; occurred_at?: string; created_at?: string }
export interface ConversationDetail extends ConversationItem {
  messages: Message[]; attribution: Attribution | null; notes: string | null; events: ConversationEvent[];
}
export interface Paginated<T> { data: T[]; meta: { current_page: number; last_page: number; total: number } }
export interface Conversion {
  id: number; type: ConversionType; conversation_id: number; gclid: string | null;
  value: number | null; currency: string; occurred_at: string; sheet_synced_at: string | null; ads_synced_at: string | null;
}
export interface SheetsStatus { connected: boolean; enabled: boolean; sheet_id: string | null; tab_name: string | null; ads_sheet_id: string | null; ads_tab_name: string | null; ads_currency: string | null; service_account_email: string | null; last_synced_at: string | null; last_error: string | null; pending: number }
export interface WhatsappStatus { state: "disconnected" | "qr" | "connecting" | "connected"; qr: string | null; phone: string | null }

export class ApiError extends Error {
  status: number; errors?: Record<string, string[]>;
  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message); this.status = status; this.errors = errors;
  }
}

export const token = {
  get(): string | null { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set(v: string) { try { localStorage.setItem(TOKEN_KEY, v); } catch { /* مساحة التخزين غير متاحة */ } },
  clear() { try { localStorage.removeItem(TOKEN_KEY); } catch { /* */ } },
};

function toLogin() {
  token.clear();
  if (typeof window !== "undefined" && !window.location.pathname.startsWith("/admin/login")) {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/admin/login";
  }
}

export async function api<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
  if (MOCK) return mockRequest(method, path, body) as Promise<T>;
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token.get() ? { Authorization: `Bearer ${token.get()}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("تعذّر الاتصال بالخادم. تأكّدي من تشغيله ثم أعيدي المحاولة.", 0);
  }
  if (res.status === 401 && !path.startsWith("/admin/login")) { toLogin(); throw new ApiError("انتهت الجلسة", 401); }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (res.status === 429) throw new ApiError("طلبات كثيرة خلال وقت قصير. انتظري دقيقة ثم أعيدي المحاولة.", 429);
  if (!res.ok) throw new ApiError(data?.message ?? "حدث خطأ غير متوقع", res.status, data?.errors);
  return data as T;
}

export const get = <T,>(p: string) => api<T>("GET", p);
export const post = <T,>(p: string, b?: unknown) => api<T>("POST", p, b ?? {});
export const put = <T,>(p: string, b: unknown) => api<T>("PUT", p, b);
export const patch = <T,>(p: string, b: unknown) => api<T>("PATCH", p, b);
export const del = <T,>(p: string, b?: unknown) => api<T>("DELETE", p, b);

/* ——— تسميات عربية مشتركة ——— */
export const STAGE_LABEL: Record<LeadStage, string> = {
  new: "جديدة", engaged: "متفاعلة", qualified: "مؤهَّلة", handed_off: "حُوِّلت لواتساب",
  booked: "حجزت جلسة", closed: "مغلقة", lost: "انقطعت",
};
export const STATUS_LABEL: Record<ConvStatus, string> = { open: "مفتوحة", waiting: "بانتظار الرد", closed: "مغلقة" };
export const CONVERSION_LABEL: Record<ConversionType, string> = {
  chat_started: "بدأت محادثة", qualified_lead: "عميلة مؤهَّلة", whatsapp_click: "نقرة واتساب (send_whatsapp)",
  whatsapp_conversation: "وصلت رسالتها (accept_whatsapp)", booking_requested: "طلبت حجزاً (booking_request)", booked: "أول دفعة (one_payment)",
  paid_customer: "زبونة دافعة — إجمالي المدفوع (money_all)",
};
export const CATEGORY_LABEL: Record<KnowledgeCategory, string> = {
  service: "خدمة", price: "سعر", faq: "سؤال شائع", policy: "سياسة", style: "أسلوب كلام", script: "سيناريو رد",
};

const nf = new Intl.NumberFormat("en-US");
export const num = (n: number | null | undefined) => nf.format(n ?? 0);
export function fmtDate(iso: string | null | undefined, withTime = true) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-u-nu-latn", {
    day: "numeric", month: "short", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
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
