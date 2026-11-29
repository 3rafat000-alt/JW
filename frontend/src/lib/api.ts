const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

export type ChatMessage = { id: number | string; role: "user" | "assistant" | "owner"; content: string; created_at?: string };
export type PublicConfig = {
  brand: { name: string };
  whatsapp_number: string | null;
  assistant: { name: string; greeting: string; disclosure: string };
  tracking: { gtm_id: string | null };
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Accept: "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    let message = "تعذّر الاتصال، حاولي مرة أخرى.";
    try { message = (await res.json()).message ?? message; } catch { /* ignore */ }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const getConfig = () => request<PublicConfig>("/public/config");

export const startSession = (attr: object, topic?: string) =>
  request<{ session_token: string; ref_code: string; greeting: string; messages: ChatMessage[] }>(
    "/public/chat/sessions", { method: "POST", body: JSON.stringify(topic ? { ...attr, topic } : attr) });

export const getSession = (token: string) =>
  request<{ session_token: string; ref_code: string; status: string; messages: ChatMessage[] }>(
    `/public/chat/sessions/${token}`);

export const sendMessage = (token: string, content: string) =>
  request<{ message: ChatMessage; reply: ChatMessage | null; handoff: { suggested: boolean; whatsapp_url: string | null; booking_ready: boolean; ref_code: string }; status: string }>(
    `/public/chat/sessions/${token}/messages`, { method: "POST", body: JSON.stringify({ content }) });

export const handoff = (token: string, body: { name?: string; phone?: string } = {}) =>
  request<{ whatsapp_url: string; ref_code: string }>(
    `/public/chat/sessions/${token}/handoff`, { method: "POST", body: JSON.stringify(body) });
