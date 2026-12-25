import type { ConsentState } from "@/domain/tracking/Tracking";

export interface ConsentRepository {
  get(): ConsentState | null;
  set(state: ConsentState): void;
}
