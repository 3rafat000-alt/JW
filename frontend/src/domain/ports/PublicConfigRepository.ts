import type { PublicConfig } from "@/domain/chat/Chat";

export interface PublicConfigRepository {
  getConfig(): Promise<PublicConfig>;
}
