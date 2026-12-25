import type { ConsentState } from "@/domain/tracking/Tracking";

/** منفذ قناة القياس (Google Tag Manager / dataLayer) — لا تعرف الطبقات العليا تفاصيل GTM. */
export interface TrackingGateway {
  push(event: Record<string, unknown>): void;
  initConsent(): void;
  updateConsent(state: ConsentState): void;
}
