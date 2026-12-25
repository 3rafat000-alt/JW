import type { StoragePort } from "@/domain/ports/StoragePort";

/** تخزين المتصفح مع تجاهل أي خطأ (وضع التصفّح الخاص أو منع التخزين). */
export class BrowserStorage implements StoragePort {
  get(key: string): string | null {
    try {
      return typeof window === "undefined" ? null : window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  set(key: string, value: string): void {
    try {
      if (typeof window !== "undefined") window.localStorage.setItem(key, value);
    } catch {
      /* ignore */
    }
  }

  remove(key: string): void {
    try {
      if (typeof window !== "undefined") window.localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  }

  getSession(key: string): string | null {
    try {
      return typeof window === "undefined" ? null : window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  }

  setSession(key: string, value: string): void {
    try {
      if (typeof window !== "undefined") window.sessionStorage.setItem(key, value);
    } catch {
      /* ignore */
    }
  }

  removeSession(key: string): void {
    try {
      if (typeof window !== "undefined") window.sessionStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  }
}
