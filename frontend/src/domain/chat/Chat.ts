export type ChatRole = "user" | "assistant" | "owner";

export type ChatMessage = {
  id: number | string;
  role: ChatRole;
  content: string;
  created_at?: string;
};

export type ChatSession = {
  session_token: string;
  ref_code: string;
  status?: string;
  greeting?: string;
  messages: ChatMessage[];
};

export type HandoffInfo = {
  suggested: boolean;
  whatsapp_url: string | null;
  booking_ready: boolean;
  ref_code: string;
};

export type SendMessageResult = {
  message: ChatMessage;
  reply: ChatMessage | null;
  handoff: HandoffInfo;
  status: string;
};

export type Attribution = {
  utm: { source?: string; medium?: string; campaign?: string; term?: string; content?: string };
  gclid?: string;
  wbraid?: string;
  gbraid?: string;
  landing_url?: string;
  referrer?: string;
};

export type PublicConfig = {
  brand: { name: string };
  whatsapp_number: string | null;
  assistant: { name: string; greeting: string; disclosure: string };
  tracking: { gtm_id: string | null };
  whatsapp?: { connected: boolean; state?: string; number_source?: string };
  content?: Record<string, unknown>;
};

export type PublicWhatsappStatus = {
  connected: boolean;
  state: string;
  whatsapp_number: string | null;
  number_source: string;
  checked_at: string;
};

export type HandoffStatus = {
  session_token: string;
  ref_code: string;
  channel: string;
  whatsapp_received: boolean;
  received_at: string | null;
};
