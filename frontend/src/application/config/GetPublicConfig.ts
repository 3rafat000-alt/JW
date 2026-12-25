import type { PublicConfig } from "@/domain/chat/Chat";
import type { PublicConfigRepository } from "@/domain/ports/PublicConfigRepository";

export class GetPublicConfig {
  constructor(private readonly repository: PublicConfigRepository) {}
  execute(): Promise<PublicConfig> {
    return this.repository.getConfig();
  }
}
