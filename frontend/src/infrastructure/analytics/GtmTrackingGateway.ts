import type { TrackingGateway } from "@/domain/ports/TrackingGateway";
import type { ConsentState } from "@/domain/tracking/Tracking";

type DataLayerWindow = Window & { dataLayer?: unknown[] };

const DENIED = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" };
const GRANTED = { ad_storage: "granted", ad_user_data: "granted", ad_personalization: "granted", analytics_storage: "granted" };

/** قناة Google Tag Manager: تدفع الأحداث والأوامر إلى window.dataLayer. */
export class GtmTrackingGateway implements TrackingGateway {
  private layer(): unknown[] | null {
    if (typeof window === "undefined") return null;
    const w = window as DataLayerWindow;
    w.dataLayer = w.dataLayer || [];
    return w.dataLayer;
  }

  push(event: Record<string, unknown>): void {
    this.layer()?.push(event);
  }

  /** أمر gtag() بصيغة arguments التي يفهمها GTM */
  private gtag(...args: unknown[]): void {
    // eslint-disable-next-line prefer-rest-params
    this.layer()?.push(arguments);
    void args;
  }

  initConsent(): void {
    this.gtag("consent", "default", { ...DENIED, wait_for_update: 500 });
  }

  updateConsent(state: ConsentState): void {
    this.gtag("consent", "update", state === "granted" ? GRANTED : DENIED);
  }
}
