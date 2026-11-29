"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  PaperAirplaneIcon, XMarkIcon, InformationCircleIcon,
} from "@heroicons/react/24/outline";
import { WhatsAppIcon } from "@/components/site/Buttons";
import { useSite } from "@/components/site/SiteProvider";
import { captureAttribution, getSessionToken, setSessionToken, track } from "@/lib/tracking";
import { getSession, handoff, sendMessage, startSession, type ChatMessage } from "@/lib/api";

const FALLBACK_GREETING = "هلا وغلا يا هلا بكِ.. أنا جواهر، شلونكِ؟ تفضلي وقولي لي شو اللي مضايقكِ، أنا سامعتكِ.";

/** شريط هادئ يوضّح الطريق (بلا شريط تعريفي ثابت): الخصوصية ثم الشيخة على واتساب عند الرغبة. */
const QUIET_NOTE = "خصوصية تامة: كلامكِ يبقى بيننا، وتقدرين تكمّلين مع الشيخة جواهر على واتساب متى شئتِ.";

export default function ChatPanel({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { config, chatCtx } = useSite();
  const [token, setToken] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggest, setSuggest] = useState(false);
  const [booking, setBooking] = useState<{ ref: string } | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [booting, setBooting] = useState(false);
  const started = useRef(false);
  const sentOnce = useRef(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const greeting = config?.assistant.greeting || FALLBACK_GREETING;

  const boot = useCallback(async () => {
    if (started.current) return;
    started.current = true;
    setBooting(true);
    try {
      const existing = getSessionToken();
      if (existing) {
        try {
          const s = await getSession(existing);
          setToken(s.session_token);
          setMessages(s.messages);
          setBooting(false);
          return;
        } catch { /* expired: start a new one */ }
      }
      const s = await startSession(captureAttribution(), chatCtx.topic);
      setSessionToken(s.session_token);
      setToken(s.session_token);
      setMessages(s.messages.length ? s.messages : [{ id: "g", role: "assistant", content: s.greeting || greeting }]);
    } catch {
      started.current = false;
      setMessages([{ id: "g", role: "assistant", content: greeting }]);
      setError("تعذّر الاتصال الآن. يمكنك المتابعة مع الشيخة مباشرة على واتساب.");
    } finally {
      setBooting(false);
    }
  }, [greeting, chatCtx.topic]);

  useEffect(() => {
    if (open) {
      track("chat_open");
      const t = setTimeout(() => { void boot(); inputRef.current?.focus(); }, 0);
      return () => clearTimeout(t);
    }
  }, [open, boot]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, typing, open]);

  // أثناء تولّي الشيخة المحادثة نستعلم عن الردود الجديدة
  useEffect(() => {
    if (!open || !waiting || !token) return;
    const id = setInterval(async () => {
      try {
        const s = await getSession(token);
        setMessages(s.messages);
        if (s.messages[s.messages.length - 1]?.role !== "user") setWaiting(false);
      } catch { /* ignore */ }
    }, 6000);
    return () => clearInterval(id);
  }, [open, waiting, token]);

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput("");
    await sendText(text);
  }

  async function sendText(text: string, tk: string | null = token) {
    if (!text || !tk || typing) return;
    setError(null);
    setMessages((m) => [...m, { id: `u${Date.now()}`, role: "user", content: text }]);
    setTyping(true);
    if (!sentOnce.current) { sentOnce.current = true; track("chat_started"); }
    try {
      const r = await sendMessage(tk, text);
      setMessages((m) => [...m, ...(r.reply ? [r.reply] : [])]);
      setWaiting(!r.reply);
      if (r.handoff.suggested) setSuggest(true);
      if (r.handoff.booking_ready && !booking) {
        setBooking({ ref: r.handoff.ref_code });
        // إشارة مبكرة لـGoogle: عميلة جاهزة للحجز (GA4: generate_lead) مع رقم الاستشارة لربطها بالتحويل لاحقاً.
        track("booking_ready", { consultation_id: r.handoff.ref_code });
        track("generate_lead", { consultation_id: r.handoff.ref_code, lead_source: "chat" });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ، حاولي مرة أخرى.");
    } finally {
      setTyping(false);
    }
  }

  // سؤال جاهز من بطاقة المساعدة: يُرسَل مرة واحدة عند كل فتح بعد أن تجهز الجلسة
  const lastNonce = useRef(0);
  useEffect(() => {
    if (!open || !token || !chatCtx.starter || chatCtx.nonce === lastNonce.current) return;
    lastNonce.current = chatCtx.nonce;
    void sendText(chatCtx.starter, token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, token, chatCtx]);

  async function goWhatsApp() {
    track("whatsapp_click", { source: "chat", consultation_id: booking?.ref });
    const win = window.open("", "_blank");
    try {
      if (!token) throw new Error("no session");
      const r = await handoff(token);
      if (win) win.location.href = r.whatsapp_url; else window.location.href = r.whatsapp_url;
    } catch {
      win?.close();
      setError("تعذّر فتح واتساب الآن، حاولي مرة أخرى بعد قليل.");
    }
  }

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label="محادثة مع جواهر"
          className="fixed inset-0 z-50 flex flex-col bg-paper md:inset-auto md:bottom-6 md:end-6 md:h-[640px] md:max-h-[calc(100dvh-3rem)] md:w-[400px] md:rounded-2xl md:border md:border-line md:shadow-2xl md:shadow-ink/15"
        >
          <header className="flex items-center gap-3 border-b border-line bg-sand px-4 py-3 md:rounded-t-2xl">
            <div className="grid size-11 place-items-center rounded-full bg-ink text-lg font-semibold text-paper" aria-hidden="true">ج</div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold leading-tight">{config?.assistant.name ?? "جواهر آل بندر"}</p>
              <p className="text-sm leading-tight text-ink-soft">أسمعكِ الآن</p>
            </div>
            <button type="button" onClick={() => onOpenChange(false)} aria-label="إغلاق المحادثة"
              className="grid size-11 place-items-center rounded-full hover:bg-sand-deep">
              <XMarkIcon className="size-6" />
            </button>
          </header>

          <div className="flex items-start gap-2 border-b border-line bg-calm-wash px-4 py-2.5 text-[0.95rem] leading-snug text-calm-deep">
            <InformationCircleIcon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <span>{QUIET_NOTE}</span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
            {booting && messages.length === 0 && <p className="text-center text-ink-soft">لحظة من فضلك…</p>}
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === "user" ? "justify-start" : "justify-end"}`}>
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[1.02rem] leading-relaxed ${
                    m.role === "user"
                      ? "rounded-ss-sm bg-ink text-paper"
                      : m.role === "owner"
                        ? "rounded-se-sm border border-bronze/40 bg-sand-deep"
                        : "rounded-se-sm border border-line bg-sand"
                  }`}
                >
                  {m.role === "owner" && <span className="mb-0.5 block text-sm font-semibold text-bronze-deep">الشيخة جواهر</span>}
                  {m.content}
                </div>
              </div>
            ))}
            {typing && (
              <div className="flex justify-end" aria-label="جارٍ الكتابة">
                <div className="flex gap-1 rounded-2xl rounded-se-sm border border-line bg-sand px-4 py-3.5">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="size-2 animate-pulse rounded-full bg-ink-soft" style={{ animationDelay: `${i * 180}ms` }} />
                  ))}
                </div>
              </div>
            )}
            {waiting && !typing && (
              <p className="text-center text-[0.95rem] text-ink-soft">سأتابع محادثتك وسيصلك ردّي هنا.</p>
            )}
            {error && <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-[0.95rem] text-danger">{error}</p>}
            <div ref={endRef} />
          </div>

          <div className="border-t border-line bg-paper px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 md:rounded-b-2xl">
            {booking && (
              <p className="mb-2 rounded-xl bg-calm-wash px-3 py-2 text-center text-[0.95rem] text-calm-deep">
                استشارتكِ جاهزة ✨ رقم الاستشارة: <b dir="ltr" className="font-semibold">{booking.ref}</b>
              </p>
            )}
            <button
              type="button"
              onClick={goWhatsApp}
              className={`mb-2.5 inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl font-semibold transition-colors ${
                suggest || booking ? "bg-calm text-white hover:bg-calm-deep" : "border border-calm/40 bg-calm-wash text-calm-deep hover:bg-calm-wash/60"
              }`}
            >
              <WhatsAppIcon />
              {booking ? `ثبّتي استشارتكِ على واتساب · ${booking.ref}` : "تابعي مع الشيخة على واتساب"}
            </button>
            <form onSubmit={submit} className="flex items-end gap-2">
              <label htmlFor="chat-input" className="sr-only">رسالتك</label>
              <textarea
                id="chat-input"
                ref={inputRef}
                rows={1}
                value={input}
                maxLength={1000}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void submit(); } }}
                placeholder="اكتبي رسالتك هنا…"
                className="max-h-32 min-h-[52px] flex-1 resize-none rounded-xl border border-line bg-white px-4 py-3 text-[1.05rem] leading-snug placeholder:text-ink-soft/70"
              />
              <button type="submit" disabled={!input.trim() || typing || !token} aria-label="إرسال"
                className="grid size-[52px] shrink-0 place-items-center rounded-xl bg-ink text-paper transition-colors hover:bg-bronze-deep disabled:opacity-40">
                <PaperAirplaneIcon className="size-6 -scale-x-100" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
