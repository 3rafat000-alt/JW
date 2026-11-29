"use client";

import { getConsent, writeConsent, type ConsentState } from "./consent-store";
import { promoteClickIds, track } from "./tracking";

/** يدفع أمر Consent Mode إلى dataLayer بصيغة gtag() الأصلية (كائن arguments) التي يفهمها GTM. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function gtag(..._args: unknown[]) {
  const w = window as unknown as { dataLayer?: unknown[] };
  // eslint-disable-next-line prefer-rest-params
  (w.dataLayer = w.dataLayer || []).push(arguments);
}

const DENIED = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" } as const;
const GRANTED = { ad_storage: "granted", ad_user_data: "granted", ad_personalization: "granted", analytics_storage: "granted" } as const;

/**
 * يُستدعى قبل تحميل GTM: الافتراضي مرفوض كله (Consent Mode v2)،
 * ثم يُحدَّث فوراً إلى «مقبول» إن كانت الزائرة قد وافقت سابقاً.
 */
export function initConsent() {
  gtag("consent", "default", { ...DENIED, wait_for_update: 500 });
  if (getConsent() === "granted") gtag("consent", "update", GRANTED);
}

export function setConsent(v: ConsentState) {
  writeConsent(v);
  gtag("consent", "update", v === "granted" ? GRANTED : DENIED);
  if (v === "granted") promoteClickIds();
  track(v === "granted" ? "consent_granted" : "consent_denied");
}

export { getConsent };
