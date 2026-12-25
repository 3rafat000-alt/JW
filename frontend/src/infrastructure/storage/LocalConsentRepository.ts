import type { ConsentRepository } from "@/domain/ports/ConsentRepository";
import type { StoragePort } from "@/domain/ports/StoragePort";
import type { ConsentState } from "@/domain/tracking/Tracking";

const KEY = "jw_consent";

/** قرار الموافقة فقط (بلا استيرادات دائرية): { v: "granted" | "denied", at: ISO } */
export class LocalConsentRepository implements ConsentRepository {
  constructor(private readonly storage: StoragePort) {}

  get(): ConsentState | null {
    try {
      const raw = this.storage.get(KEY);
      if (!raw) return null;
      const v = (JSON.parse(raw) as { v?: string }).v;
      return v === "granted" || v === "denied" ? v : null;
    } catch {
      return null;
    }
  }

  set(state: ConsentState): void {
    this.storage.set(KEY, JSON.stringify({ v: state, at: new Date().toISOString() }));
  }
}
