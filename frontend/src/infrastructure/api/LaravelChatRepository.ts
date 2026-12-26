import type { Attribution, ChatSession, HandoffStatus, SendMessageResult } from "@/domain/chat/Chat";
import type { ChatRepository } from "@/domain/ports/ChatRepository";
import type { HttpClient } from "@/infrastructure/http/HttpClient";

export class LaravelChatRepository implements ChatRepository {
  constructor(private readonly http: HttpClient) {}

  startSession(attr: Attribution, topic?: string): Promise<ChatSession> {
    return this.http.request<ChatSession>("/public/chat/sessions", {
      method: "POST",
      body: JSON.stringify(topic ? { ...attr, topic } : attr),
    });
  }

  getSession(token: string): Promise<ChatSession> {
    return this.http.request<ChatSession>(`/public/chat/sessions/${token}`);
  }

  sendMessage(token: string, content: string): Promise<SendMessageResult> {
    return this.http.request<SendMessageResult>(`/public/chat/sessions/${token}/messages`, {
      method: "POST",
      body: JSON.stringify({ content }),
    });
  }

  handoff(token: string, body: { name?: string; phone?: string } = {}): Promise<{ whatsapp_url: string; ref_code: string }> {
    return this.http.request<{ whatsapp_url: string; ref_code: string }>(`/public/chat/sessions/${token}/handoff`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  }

  handoffStatus(token: string): Promise<HandoffStatus> {
    return this.http.request<HandoffStatus>(`/public/chat/sessions/${token}/handoff-status`);
  }
}
