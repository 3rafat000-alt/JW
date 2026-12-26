import type { ConsentRepository } from "@/domain/ports/ConsentRepository";
import type { TrackingGateway } from "@/domain/ports/TrackingGateway";
import type { ConsentState } from "@/domain/tracking/Tracking";
import type { AttributionTracker } from "./AttributionTracker";

/** يدير موافقة القياس (Consent Mode v2): الافتراضي مرفوض، والاختيار يُحفظ ويُبلّغ. */
export class ConsentManager {
  constructor(
    private readonly repository: ConsentRepository,
    private readonly gateway: TrackingGateway,
    private readonly tracker: AttributionTracker,
  ) {}

  /** يُستدعى قبل تحميل GTM */
  init(): void {
    this.gateway.initConsent();
    if (this.repository.get() === "granted") this.gateway.updateConsent("granted");
  }

  current(): ConsentState | null {
    return this.repository.get();
  }

  choose(state: ConsentState): void {
    this.repository.set(state);
    this.gateway.updateConsent(state);
    if (state === "granted") this.tracker.promoteClickIds();
    this.tracker.track(state === "granted" ? "consent_granted" : "consent_denied");
    if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("jw:consent", { detail: state }));
  }
}
