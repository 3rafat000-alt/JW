export type ConsentState = "granted" | "denied";

export type TrackName =
  | "page_view"
  | "cta_click"
  | "whatsapp_click"
  | "chat_open"
  | "chat_started"
  | "scroll_depth"
  | "booking_ready"
  | "generate_lead"
  | "geolocation"
  | "whatsapp_received"
  | "consent_granted"
  | "consent_denied";

export type TrackParams = Record<string, unknown>;

/** حالة العودة: هل تواصلت الزائرة عبر واتساب خلال آخر 30 يومًا؟ */
export type ReturningContact = {
  contacted: boolean;
  ref: string | null;
};
