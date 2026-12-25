/* طبقة تجريبية تعمل فقط عند NEXT_PUBLIC_MOCK=1 — بيانات وهمية للمعاينة */
import type {
  AssistantSettings, ConversationDetail, ConversationItem, Conversion, KnowledgeDoc, Stats, WhatsappStatus,
} from "@/domain/admin/types";

const wait = (ms = 220) => new Promise((r) => setTimeout(r, ms));
const ago = (min: number) => new Date(Date.now() - min * 60000).toISOString();

let assistant: AssistantSettings = {
  name: "جواهر آل بندر",
  persona_prompt: "أنتِ الشيخة جواهر آل بندر تكلّمين زبونتكِ: قلب كبير وأذن تسمع وروح خفيفة، تسمعينها وتفهمين وجعها وتدعويها للمتابعة معكِ على واتساب بأسلوب راقٍ. إن سألتكِ صراحةً عن طبيعتكِ فأجيبي بصدق أنكِ مساعدة آلية.",
  tone: "خليجية دافئة ومرحة، جمل قصيرة وواضحة، بلا استعجال ولا كلام متلعثم.",
  greeting: "هلا وغلا يا هلا بكِ.. أنا جواهر، شلونكِ؟ تفضلي وقولي لي شو اللي مضايقكِ، أنا سامعتكِ.",
  rules: ["لا تذكري أي وعد بنتيجة.", "اسألي سؤالاً واحداً في كل رسالة.", "اقترحي التواصل مع الشيخة على واتساب بعد فهم الحالة."],
  forbidden_topics: "التشخيص الطبي، الفتاوى الفقهية التفصيلية، أي مبالغ مالية غير مذكورة في المعرفة.",
  model: "openrouter/free", temperature: 0.6, max_reply_chars: 420, handoff_after_messages: 5,
  auto_reply_enabled: true, whatsapp_number: "",
  whatsapp_prefill: "مرحباً، أودّ حجز جلسة استشارة. رقمي المرجعي: {ref_code}",
  disclosure: "أنا مساعدة آلية (ذكاء اصطناعي) أعمل مع الشيخة جواهر آل بندر، وإن أردتِ كلامها المباشر فهي على واتساب.",
};

let knowledge: KnowledgeDoc[] = [
  { id: 1, title: "جلسة استشارة العلاقات", category: "service", is_active: true, chunks_count: 3, updated_at: ago(3000),
    content: "جلسة هادئة وسرّية عبر الهاتف أو الواتساب لفهم الخلاف والتهدئة وتحديد خطوات عملية." },
  { id: 2, title: "الأسعار", category: "price", is_active: true, chunks_count: 1, updated_at: ago(1500),
    content: "تُحدَّد تفاصيل الأسعار والمواعيد عبر الشيخة مباشرة بعد معرفة الحالة." },
  { id: 3, title: "هل المحادثات سرّية؟", category: "faq", is_active: false, chunks_count: 2, updated_at: ago(500),
    content: "نعم، كل ما تكتبينه يُحفظ بسرّية ولا يُشارَك مع أي جهة." },
];

const mk = (id: number, channel: "web" | "whatsapp", name: string | null, stage: ConversationItem["lead_stage"], human: boolean, min: number, unread = 0): ConversationDetail => ({
  id, channel, status: unread ? "waiting" : "open", lead_stage: stage, contact_name: name,
  contact_phone: channel === "whatsapp" ? `+000 55 ${100 + id} ${200 + id}` : null,
  last_message_preview: "أشعر أنني لا أستطيع النوم منذ أسبوع وأحتاج من يسمعني", last_message_at: ago(min), unread,
  human_controlled: human, ref_code: `JW-${4000 + id}`, tags: [], paid_total: 0, contact_is_lid: false, created_at: ago(min + 8),
  messages: [
    { id: id * 10 + 1, role: "assistant", content: "هلا وغلا يا هلا بكِ.. أنا جواهر. تفضّلي وقولي لي شو اللي مضايقكِ.", created_at: ago(min + 8) },
    { id: id * 10 + 2, role: "user", content: "بيني وبين زوجي خلاف طويل وأشعر بالتعب", created_at: ago(min + 6) },
    { id: id * 10 + 3, role: "assistant", content: "أقدّر تعبكِ. منذ متى بدأ هذا الخلاف؟", created_at: ago(min + 5) },
    { id: id * 10 + 4, role: "user", content: "أشعر أنني لا أستطيع النوم منذ أسبوع وأحتاج من يسمعني", created_at: ago(min) },
  ],
  attribution: { source: "google", medium: "cpc", campaign: "relations-search", term: "استشارة علاقات", content: null, gclid: "Cj0KCQ-demo-" + id, landing_url: "/", referrer: "https://www.google.com/" },
  notes: null, events: [{ type: "chat_started", occurred_at: ago(min + 8) }, { type: "whatsapp_click", occurred_at: ago(min + 1) }],
});
const conversations: ConversationDetail[] = [
  mk(1, "web", null, "engaged", false, 4, 2), mk(2, "whatsapp", "أم محمد", "handed_off", false, 25, 1),
  mk(3, "whatsapp", "نورة", "qualified", true, 190), mk(4, "web", null, "new", false, 600),
  mk(5, "web", "هدى", "booked", true, 2600), mk(6, "whatsapp", null, "lost", false, 5000),
];

let conversions: Conversion[] = [
  { id: 1, type: "booked", conversation_id: 5, gclid: "Cj0KCQ-demo-5", value: 150, currency: "USD", occurred_at: ago(2600), sheet_synced_at: null, ads_synced_at: null },
  { id: 2, type: "whatsapp_conversation", conversation_id: 3, gclid: "Cj0KCQ-demo-3", value: null, currency: "USD", occurred_at: ago(190), sheet_synced_at: null, ads_synced_at: null },
  { id: 3, type: "qualified_lead", conversation_id: 2, gclid: "Cj0KCQ-demo-2", value: null, currency: "USD", occurred_at: ago(60), sheet_synced_at: null, ads_synced_at: null },
  { id: 4, type: "whatsapp_click", conversation_id: 1, gclid: null, value: null, currency: "USD", occurred_at: ago(5), sheet_synced_at: null, ads_synced_at: null },
];

let wa: WhatsappStatus = { state: "qr", qr: "mock-qr-payload-https://example.invalid/jw", phone: null };

function stats(days: number): Stats {
  const by_day = Array.from({ length: days }, (_, i) => {
    const d = new Date(Date.now() - (days - 1 - i) * 86400000);
    const s = 18 + Math.round(10 * Math.sin(i / 2.2) + (i % 5) * 3);
    return { date: d.toISOString().slice(0, 10), sessions: s, conversations: Math.round(s * 0.42), clicks: Math.round(s * 0.22), handoffs: Math.round(s * 0.14) };
  });
  const sum = (k: "sessions" | "conversations" | "clicks" | "handoffs") => by_day.reduce((a, b) => a + b[k], 0);
  return {
    totals: { sessions: sum("sessions"), conversations: sum("conversations"), whatsapp_clicks: sum("clicks"), handoffs: sum("handoffs"), qualified: Math.round(sum("handoffs") * 0.6), whatsapp_conversations: Math.round(sum("handoffs") * 0.8) },
    by_day,
    by_source: [
      { source: "google", campaign: "relations-search", sessions: Math.round(sum("sessions") * 0.55), handoffs: Math.round(sum("handoffs") * 0.6) },
      { source: "google", campaign: "calm-display", sessions: Math.round(sum("sessions") * 0.2), handoffs: Math.round(sum("handoffs") * 0.15) },
      { source: "direct", campaign: "—", sessions: Math.round(sum("sessions") * 0.15), handoffs: Math.round(sum("handoffs") * 0.15) },
      { source: "instagram", campaign: "bio", sessions: Math.round(sum("sessions") * 0.1), handoffs: Math.round(sum("handoffs") * 0.1) },
    ],
  };
}

function item(c: ConversationDetail): ConversationItem {
  const { messages: _m, attribution: _a, notes: _n, events: _e, ...rest } = c; void _m; void _a; void _n; void _e;
  return rest;
}

export async function mockRequest(method: string, path: string, body: unknown): Promise<unknown> {
  await wait();
  const b = (body ?? {}) as Record<string, unknown>;
  const [p, qs = ""] = path.split("?");
  const q = new URLSearchParams(qs);
  let m: RegExpMatchArray | null;

  if (p === "/admin/login") return { token: "mock-token", user: { id: 1, name: "جواهر", email: String(b.email ?? "owner@example.com") } };
  if (p === "/admin/logout") return { ok: true };
  if (p === "/admin/me") return { id: 1, name: "جواهر", email: "owner@example.com" };
  if (p === "/admin/stats") {
    const f = q.get("from"), t = q.get("to");
    return stats(f && t ? Math.round((Date.parse(t) - Date.parse(f)) / 86400000) + 1 : Number(q.get("days") ?? 30));
  }
  if (p === "/admin/sheets" && method === "GET") return { connected: true, enabled: true, sheet_id: "1xCR…demo", tab_name: "الورقة1", ads_sheet_id: null, ads_tab_name: "Ads", ads_currency: "SAR", service_account_email: "jwah-777@jwah-504411.iam.gserviceaccount.com", last_synced_at: new Date().toISOString(), last_error: null, pending: 0 };
  if (p === "/admin/sheets" && method === "PUT") return { ok: true, title: "WAH-JWAH", ads_title: "JW-Ads", tab: String(b.tab_name ?? "الورقة1"), service_account_email: "jwah-777@jwah-504411.iam.gserviceaccount.com" };
  if (p === "/admin/sheets" && method === "DELETE") return { ok: true };
  if (p === "/admin/sheets/rebuild") return { rows: 5, ads_rows: 3 };
  if (p === "/admin/sheets/backfill") return { sent: 3, failed: 0, pending: 0 };
  if (p === "/admin/health") return { status: "warn", checked_at: new Date().toISOString(), checks: [{ key: "sheets", label: "الورقة وGoogle Ads", status: "ok", detail: "كل الإحالات مكتوبة في الورقة." }, { key: "llm", label: "ردود المساعدة", status: "warn", detail: "رصيد OpenRouter لا يكفي للنموذج المدفوع، فتعمل المساعدة بالنموذج المجاني." }, { key: "whatsapp", label: "واتساب", status: "ok", detail: "الجسر متصل ويستقبل الرسائل." }, { key: "scheduler", label: "المهام التلقائية", status: "ok", detail: "المجدول يعمل." }, { key: "learning", label: "تدريب المساعدة", status: "ok", detail: "لا قواعد معلّقة." }] };
  if (p === "/admin/live") return { online: 3, last_24h: 41, visitors: [
    { id: "a1b2c3d4", country: "SA", path: "/", source: null, is_ads: true, seconds_on_site: 95, idle_seconds: 4 },
    { id: "e5f6a7b8", country: "KW", path: "/", source: "instagram", is_ads: false, seconds_on_site: 20, idle_seconds: 8 },
    { id: "c9d0e1f2", country: "TR", path: "/privacy", source: null, is_ads: false, seconds_on_site: 410, idle_seconds: 12 },
  ], countries: [{ country: "SA", count: 18 }, { country: "KW", count: 9 }, { country: "TR", count: 7 }, { country: "AE", count: 4 }, { country: null, count: 3 }] };
  if (p === "/admin/push/config") return { public_key: null, devices: 0, categories: ["visits", "messages", "bookings", "crisis", "payments", "ads"] };
  if (p === "/admin/push/test") return { sent: 0 };
  if (p === "/admin/badges") return { unread_conversations: 2, pending_learning: 1, pending_ads: 0 };

  if (p === "/admin/assistant" && method === "GET") return assistant;
  if (p === "/admin/assistant" && method === "PUT") { assistant = { ...assistant, ...(b as Partial<AssistantSettings>) }; return assistant; }
  if (p === "/admin/assistant/test") {
    const hits = knowledge.filter((k) => k.is_active).slice(0, 2);
    return { reply: "أهلاً بكِ، أسمعكِ جيداً. هل تحبين أن تخبريني منذ متى تشعرين بهذا؟ (ردّ تجريبي)", sources: hits.map((k, i) => ({ id: k.id, title: k.title, score: +(0.82 - i * 0.17).toFixed(2) })) };
  }

  if (p === "/admin/knowledge" && method === "GET") return knowledge;
  if (p === "/admin/knowledge" && method === "POST") {
    const d: KnowledgeDoc = { id: Date.now(), title: String(b.title), category: b.category as KnowledgeDoc["category"], content: String(b.content), is_active: b.is_active !== false, chunks_count: Math.max(1, Math.ceil(String(b.content).length / 500)), updated_at: new Date().toISOString() };
    knowledge = [d, ...knowledge]; return d;
  }
  if ((m = p.match(/^\/admin\/knowledge\/(\d+)$/))) {
    const id = +m[1];
    if (method === "DELETE") { knowledge = knowledge.filter((k) => k.id !== id); return { ok: true }; }
    knowledge = knowledge.map((k) => (k.id === id ? { ...k, ...(b as Partial<KnowledgeDoc>), chunks_count: Math.max(1, Math.ceil(String(b.content ?? k.content).length / 500)), updated_at: new Date().toISOString() } : k));
    return knowledge.find((k) => k.id === id);
  }

  if (p === "/admin/conversations") {
    let list = conversations.map(item);
    const ch = q.get("channel"), st = q.get("status"), s = q.get("q");
    if (ch) list = list.filter((c) => c.channel === ch);
    if (st) list = list.filter((c) => c.status === st);
    if (s) list = list.filter((c) => `${c.contact_name ?? ""} ${c.contact_phone ?? ""} ${c.ref_code} ${c.last_message_preview}`.includes(s));
    list.sort((a, c) => +new Date(c.last_message_at) - +new Date(a.last_message_at));
    const page = Number(q.get("page") ?? 1), per = 3;
    const slice = list.slice((page - 1) * per, page * per);
    return { data: slice, meta: { current_page: page, last_page: Math.max(1, Math.ceil(list.length / per)), total: list.length } };
  }
  if (p === "/admin/conversations/counts") return { web: { total: 4, unread: 2 }, whatsapp: { total: 2, unread: 1 }, recent_whatsapp: [], history_import: null };
  if ((m = p.match(/^\/admin\/conversations\/(\d+)(\/(messages|takeover|release))?$/))) {
    const id = +m[1]; const c = conversations.find((x) => x.id === id);
    if (!c) throw Object.assign(new Error("غير موجودة"), { status: 404 });
    if (m[3] === "messages") {
      c.messages.push({ id: Date.now(), role: "owner", content: String(b.content), created_at: new Date().toISOString() });
      c.last_message_at = new Date().toISOString(); c.last_message_preview = String(b.content); return c;
    }
    if (m[3] === "takeover") { c.human_controlled = true; c.unread = 0; return c; }
    if (m[3] === "release") { c.human_controlled = false; return c; }
    if (method === "PATCH") { Object.assign(c, b); return c; }
    c.unread = 0; return c;
  }

  if (p === "/admin/conversions" && method === "GET") {
    let l = conversions; const t = q.get("type");
    if (t) l = l.filter((x) => x.type === t);
    return l;
  }
  if (p === "/admin/conversions" && method === "POST") {
    const c = conversations.find((x) => x.id === Number(b.conversation_id));
    const n: Conversion = { id: Date.now(), type: b.type as Conversion["type"], conversation_id: Number(b.conversation_id), gclid: c?.attribution?.gclid ?? null, value: b.value != null ? Number(b.value) : null, currency: "USD", occurred_at: new Date().toISOString(), sheet_synced_at: null, ads_synced_at: null };
    conversions = [n, ...conversions]; return n;
  }

  if (p === "/admin/whatsapp/status") return wa;
  if (p === "/admin/whatsapp/restart") { wa = { state: "qr", qr: "mock-qr-payload-" + Date.now(), phone: null }; return { ok: true }; }
  if (p === "/admin/whatsapp/logout") { wa = { state: "disconnected", qr: null, phone: null }; return { ok: true }; }

  throw Object.assign(new Error("المسار غير مدعوم في الوضع التجريبي: " + p), { status: 404 });
}
