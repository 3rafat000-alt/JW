import { adminSession } from "@/infrastructure/admin/AdminSessionStore";
import { mockRequest } from "@/infrastructure/admin/admin-mock";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
export const MOCK = process.env.NEXT_PUBLIC_MOCK === "1";

export class ApiError extends Error {
  readonly status: number;
  readonly errors?: Record<string, string[]>;

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

function toLogin() {
  adminSession.clear();
  if (typeof window !== "undefined" && !window.location.pathname.startsWith("/admin/login")) {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/admin/login";
  }
}

/** عميل HTTP واحد لكل طلبات لوحة الإدارة. */
export async function adminRequest<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
  if (MOCK) return mockRequest(method, path, body) as Promise<T>;

  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(adminSession.get() ? { Authorization: `Bearer ${adminSession.get()}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("تعذّر الاتصال بالخادم. تأكّدي من تشغيله ثم أعيدي المحاولة.", 0);
  }

  if (res.status === 401 && !path.startsWith("/admin/login")) {
    toLogin();
    throw new ApiError("انتهت الجلسة، سجّلي الدخول من جديد.", 401);
  }
  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => ({}));
  if (res.status === 429) {
    throw new ApiError(data?.message ?? "طلبات كثيرة خلال وقت قصير. انتظري دقيقة ثم أعيدي المحاولة.", 429);
  }
  if (!res.ok) throw new ApiError(data?.message ?? "حدث خطأ غير متوقع", res.status, data?.errors);
  return data as T;
}

export const get = <T,>(path: string) => adminRequest<T>("GET", path);
export const post = <T,>(path: string, body?: unknown) => adminRequest<T>("POST", path, body ?? {});
export const put = <T,>(path: string, body: unknown) => adminRequest<T>("PUT", path, body);
export const patch = <T,>(path: string, body: unknown) => adminRequest<T>("PATCH", path, body);
export const del = <T,>(path: string, body?: unknown) => adminRequest<T>("DELETE", path, body);
