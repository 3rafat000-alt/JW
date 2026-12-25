const TOKEN_KEY = "jw_admin_token";

/** تخزين رمز جلسة الإدارة (Sanctum) في المتصفح. */
export class AdminSessionStore {
  get(): string | null {
    try {
      return typeof window === "undefined" ? null : window.localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }

  set(value: string): void {
    try {
      window.localStorage.setItem(TOKEN_KEY, value);
    } catch {
      /* مساحة التخزين غير متاحة */
    }
  }

  clear(): void {
    try {
      window.localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  }
}

export const adminSession = new AdminSessionStore();
