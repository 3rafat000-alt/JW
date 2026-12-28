import type { PublicWhatsappStatus } from "@/domain/chat/Chat";
import type { PublicConfigRepository } from "@/domain/ports/PublicConfigRepository";

export class GetWhatsappStatus {
  constructor(private readonly repository: PublicConfigRepository) {}
  execute(): Promise<PublicWhatsappStatus> {
    return this.repository.getWhatsappStatus();
  }
}
