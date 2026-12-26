import type { Attribution, ChatSession, HandoffStatus, SendMessageResult } from "@/domain/chat/Chat";

export interface ChatRepository {
  startSession(attr: Attribution, topic?: string): Promise<ChatSession>;
  getSession(token: string): Promise<ChatSession>;
  sendMessage(token: string, content: string): Promise<SendMessageResult>;
  handoff(token: string, body?: { name?: string; phone?: string }): Promise<{ whatsapp_url: string; ref_code: string }>;
  handoffStatus(token: string): Promise<HandoffStatus>;
}
