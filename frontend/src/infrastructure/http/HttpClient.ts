export class HttpError extends Error {
  readonly status: number;
  readonly errors?: Record<string, string[]>;

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.errors = errors;
  }
}

/** عميل HTTP بسيط لطلب JSON من الـ API العام (Laravel). */
export class HttpClient {
  constructor(private readonly baseUrl: string) {}

  async request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", Accept: "application/json", ...(init?.headers ?? {}) },
    });
    if (!res.ok) {
      let message = "تعذّر الاتصال، حاولي مرة أخرى.";
      try {
        const body = (await res.json()) as { message?: string };
        if (body.message) message = body.message;
      } catch {
        /* ignore non-json errors */
      }
      throw new HttpError(message, res.status);
    }
    return res.json() as Promise<T>;
  }
}
