import type { PublicConfig, PublicWhatsappStatus } from "@/domain/chat/Chat";

export interface PublicConfigRepository {
  getConfig(): Promise<PublicConfig>;
  getWhatsappStatus(): Promise<PublicWhatsappStatus>;
}
