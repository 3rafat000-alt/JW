import type { PublicConfig, PublicWhatsappStatus } from "@/domain/chat/Chat";
import type { PublicConfigRepository } from "@/domain/ports/PublicConfigRepository";
import type { HttpClient } from "@/infrastructure/http/HttpClient";

export class LaravelPublicConfigRepository implements PublicConfigRepository {
  constructor(private readonly http: HttpClient) {}

  getConfig(): Promise<PublicConfig> {
    return this.http.request<PublicConfig>("/public/config");
  }

  getWhatsappStatus(): Promise<PublicWhatsappStatus> {
    return this.http.request<PublicWhatsappStatus>("/public/whatsapp-status");
  }
}
