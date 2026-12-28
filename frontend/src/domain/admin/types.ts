/* =========================================================================
   عقود أنواع لوحة الإدارة — مطابقة لما يرجعه Laravel (Admin API)
   ========================================================================= */

export type Role = "user" | "assistant" | "owner";
export type LeadStage = "new" | "engaged" | "qualified" | "handed_off" | "booked" | "closed" | "lost";
export type ConvStatus = "open" | "waiting" | "closed";
export type Channel = "web" | "whatsapp";
export type ConversionType =
  | "chat_started"
  | "qualified_lead"
  | "whatsapp_click"
  | "whatsapp_conversation"
  | "booking_requested"
  | "booked"
  | "paid_customer";
export type KnowledgeCategory = "service" | "price" | "faq" | "policy" | "style" | "script";

export interface AdminUser {
  id: number;
  name: string;
  email: string;
}

export interface Stats {
  totals: {
    sessions: number;
    conversations: number;
    whatsapp_clicks: number;
    handoffs: number;
    qualified: number;
    whatsapp_conversations: number;
  };
  by_day: { date: string; sessions: number; conversations: number; handoffs: number; clicks: number }[];
  by_source: { source: string; campaign: string; sessions: number; handoffs: number }[];
}

export interface AssistantSettings {
  name: string;
  persona_prompt: string;
  tone: string;
  greeting: string;
  rules: string[];
  forbidden_topics: string;
  model: string;
  temperature: number;
  max_reply_chars: number;
  handoff_after_messages: number;
  auto_reply_enabled: boolean;
  whatsapp_number: string;
  whatsapp_prefill: string;
  disclosure: string;
  owner_alert_number?: string;
  site_content?: Record<string, unknown> | null;
}

export interface KnowledgeDoc {
  id: number;
  title: string;
  category: KnowledgeCategory;
  content: string;
  is_active: boolean;
  chunks_count: number;
  updated_at: string;
}

export interface Message {
  id: number;
  role: Role;
  content: string;
  created_at: string;
}

export interface ConversationItem {
  id: number;
  channel: Channel;
  status: ConvStatus;
  lead_stage: LeadStage;
  contact_name: string | null;
  contact_phone: string | null;
  last_message_preview: string;
  last_message_at: string;
  unread: number;
  human_controlled: boolean;
  ref_code: string;
  tags: string[];
  paid_total: number;
  payments_count?: number;
  customer_class?: string;
  customer_class_label?: string;
  created_at: string | null;
  contact_is_lid?: boolean;
  agent_stage?: string | null;
  agent_stage_label?: string | null;
}

export interface Attribution {
  source?: string | null;
  medium?: string | null;
  campaign?: string | null;
  term?: string | null;
  content?: string | null;
  gclid?: string | null;
  landing_url?: string | null;
  referrer?: string | null;
}

export interface ConversationEvent {
  id?: number;
  type?: string;
  event?: string;
  params?: Record<string, unknown> | null;
  occurred_at?: string;
  created_at?: string;
}

export interface CustomerProfile {
  class: string;
  class_label: string;
  payments_count: number;
  paid_total: number;
  whatsapp_received: boolean;
  whatsapp_received_at: string | null;
  pages: string[];
  interests: string[];
  messages_count: number;
  events_count: number;
  geo: { lat: number; lng: number; accuracy?: number | null } | null;
  first_name?: string | null;
  nationality?: string | null;
  gender?: string | null;
  milestones: { key: string; label: string; at: string }[];
  summary: string;
}

export interface ConversationDetail extends ConversationItem {
  messages: Message[];
  attribution: Attribution | null;
  notes: string | null;
  events: ConversationEvent[];
  profile?: CustomerProfile | null;
  intake?: Record<string, unknown> | null;
  memory_summary?: string | null;
}

export interface VoiceOverview {
  enabled: boolean;
  status: string;
  provider: string;
  provider_configured: boolean;
  voice_id: string | null;
  consent_at: string | null;
  consent_by: string | null;
  revoked_at: string | null;
  recordings: { id: number; original_name: string | null; mime: string | null; size: number; created_at: string | null }[];
  whatsapp_audio_bridge: boolean;
}

export interface AgentOverview {
  generated_at: string;
  totals: {
    conversations: number;
    new_24h: number;
    new_7d: number;
    completed: number;
    whatsapp_conversations: number;
    whatsapp_received_events: number;
    whatsapp_handoffs: number;
    buyers: number;
    vips: number;
    geo_shared: number;
  };
  intake: { avg_completeness: number; filled_conversations: number; with_intake: number };
  reply_quality: { assistant_messages: number; user_messages: number; fallback_replies: number; reply_ratio: number };
  stages: { key: string; label: string; count: number }[];
  top_topics: { topic: string; count: number }[];
  top_questions: { question: string; count: number }[];
  needs_followup: {
    id: number;
    name: string;
    ref_code: string;
    channel: string;
    stage_label: string;
    reason: string;
    last_message_at: string | null;
  }[];
  knowledge_gaps: { title: string; content: string; run_date: string | null }[];
  learning: {
    runs_total: number;
    pending: number;
    applied: number;
    running: number;
    recent: {
      id: number;
      run_date: string | null;
      kind: string;
      status: string;
      conversations_analyzed: number;
      messages_analyzed: number;
      summary: string | null;
      rules_count: number;
      progress: string | null;
      created_at: string | null;
    }[];
  };
}

export interface Paginated<T> {
  data: T[];
  meta: { current_page: number; last_page: number; total: number };
}

export interface Conversion {
  id: number;
  type: ConversionType;
  conversation_id: number;
  gclid: string | null;
  value: number | null;
  currency: string;
  occurred_at: string;
  sheet_synced_at: string | null;
  ads_synced_at: string | null;
}

export interface SheetsStatus {
  connected: boolean;
  enabled: boolean;
  sheet_id: string | null;
  tab_name: string | null;
  ads_sheet_id: string | null;
  ads_tab_name: string | null;
  ads_currency: string | null;
  service_account_email: string | null;
  last_synced_at: string | null;
  last_error: string | null;
  pending: number;
}

export interface WhatsappStatus {
  state: "disconnected" | "qr" | "connecting" | "connected";
  qr: string | null;
  phone: string | null;
  paired?: boolean;
  login?: "phone" | "lid" | string;
  connected_since?: string | null;
  last_disconnect?: { code: number | null; reason: string; at: string } | null;
  auth_backup_at?: string | null;
  auth_backups?: number;
  connected?: boolean;
  checked_at?: string | null;
  server_time?: string | null;
  saved_number?: string | null;
  site?: {
    whatsapp_available: boolean;
    number_hidden: boolean;
    buttons_disabled: boolean;
    number: string | null;
  };
  ads_guard?: AdsGuardStatus;
}

export type AdsGuardState =
  | "disabled"
  | "unconfigured"
  | "waiting"
  | "paused"
  | "idle";

export interface AdsGuardPausedCampaign {
  campaign_id: string;
  campaign_name: string | null;
  paused_at: string | null;
  last_error: string | null;
}

export interface AdsGuardStatus {
  enabled: boolean;
  configured: boolean;
  missing: string[];
  customer_id: string | null;
  status: AdsGuardState;
  whatsapp_connected: boolean;
  whatsapp_state: string;
  disconnected_since: string | null;
  grace_seconds: number;
  paused_campaigns: AdsGuardPausedCampaign[];
  last_run_at: string | null;
  last_action: string | null;
  last_action_at: string | null;
  last_error: string | null;
}

export interface InboxCounts {
  web: { total: number; unread: number };
  whatsapp: { total: number; unread: number };
  recent_whatsapp: { at: string; phone: string; outcome: string }[];
  history_import?: { chats: number; messages: number; at: string } | null;
}

export interface LearningLog {
  id: number;
  run_date: string;
  conversations_analyzed: number;
  messages_analyzed: number;
  summary: string | null;
  applied_rules: string[] | null;
  suggested_knowledge: { title: string; content: string }[] | null;
  status: "applied" | "pending" | "rejected" | "skipped" | "failed" | "queued" | "running";
  created_at: string;
  kind?: "daily" | "deep";
  progress?: string | null;
}

export type ProposalKind = "negative" | "promotion" | "pause_keyword" | "budget" | "advice";
export type ProposalStatus = "pending" | "accepted" | "rejected" | "applied" | "failed";

export interface AdsProposal {
  id: number;
  kind: ProposalKind;
  title: string;
  status: ProposalStatus;
  error: string | null;
  detail: Record<string, string | number>;
  created_at: string;
  decided_at: string | null;
  applied_at: string | null;
}

export interface AdsTotals {
  cost: number;
  clicks: number;
  impr: number;
  conv: number;
  cpa: number | null;
  ctr: number;
  cpc?: number | null;
}

export interface AdsDay {
  date: string;
  cost: number;
  clicks: number;
  impr: number;
  conv: number;
  cpc: number | null;
}

export interface AdsSlice {
  name: string;
  cost: number;
  clicks: number;
  conv: number;
}

export interface AdsOverview {
  report: null | {
    date: string;
    updated_at: string;
    insights: string[] | null;
    summary: null | {
      current_7d: AdsTotals;
      previous_7d: AdsTotals;
      devices: AdsSlice[];
      hours: AdsSlice[];
      ages: AdsSlice[];
      groups: AdsSlice[];
      days3?: AdsDay[];
      budget?: number | null;
    };
  };
  proposals: AdsProposal[];
  last_contact_at: string | null;
  server_time?: string | null;
  whatsapp_guard?: AdsGuardStatus;
}

export interface PushConfig {
  public_key: string | null;
  devices: number;
}

export interface Badges {
  unread_conversations: number;
  pending_learning: number;
  pending_ads: number;
}

export type HealthCheck = { key: string; label: string; status: "ok" | "warn" | "fail"; detail: string };
export type HealthReport = { status: "ok" | "warn" | "fail"; checked_at: string; checks: HealthCheck[] };

export interface LiveVisitor {
  id: string;
  country: string | null;
  path: string;
  source: string | null;
  is_ads: boolean;
  seconds_on_site: number;
  idle_seconds: number;
}

export interface LiveSnapshot {
  online: number;
  last_24h: number;
  visitors: LiveVisitor[];
  countries: { country: string | null; count: number }[];
}
