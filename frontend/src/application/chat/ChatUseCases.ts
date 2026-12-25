import type { Attribution, ChatSession, SendMessageResult } from "@/domain/chat/Chat";
import type { ChatRepository } from "@/domain/ports/ChatRepository";

export class StartChatSession {
  constructor(private readonly repo: ChatRepository) {}
  execute(attr: Attribution, topic?: string): Promise<ChatSession> {
    return this.repo.startSession(attr, topic);
  }
}

export class ResumeChatSession {
  constructor(private readonly repo: ChatRepository) {}
  execute(token: string): Promise<ChatSession> {
    return this.repo.getSession(token);
  }
}

export class SendChatMessage {
  constructor(private readonly repo: ChatRepository) {}
  execute(token: string, content: string): Promise<SendMessageResult> {
    return this.repo.sendMessage(token, content);
  }
}

export class RequestHandoff {
  constructor(private readonly repo: ChatRepository) {}
  execute(token: string): Promise<{ whatsapp_url: string; ref_code: string }> {
    return this.repo.handoff(token);
  }
}
