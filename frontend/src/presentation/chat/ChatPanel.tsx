"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircleIcon, InformationCircleIcon, MapPinIcon, PaperAirplaneIcon, XMarkIcon } from "@heroicons/react/24/outline";
import type { ChatMessage } from "@/domain/chat/Chat";
import { attributionTracker, chatUseCases, locationSharer, visitorLocation, visitorProfile } from "@/infrastructure/container";
import { WhatsAppIcon } from "@/presentation/site/Buttons";
import { useSite } from "@/presentation/site/SiteProvider";

const FALLBACK_GREETING = "هلا والله فيج.. أنا أمينة، مساعدة الشيخة نهلى. تفضلي وقولي لي وش اللي مضايقكِ، وأنا سامعتكِ.";

/** شريط هادئ يوضّح الطريق: الخصوصية ثم الشيخة على واتساب عند الرغبة. */
const QUIET_NOTE = "خصوصية تامة: كلامكِ يبقى بيننا، وتقدرين تكمّلين مع الشيخة نهلى على واتساب متى شئتِ.";

export default function ChatPanel({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { config, chatCtx, assistantName, waConnected } = useSite();
  const [token, setToken] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggest, setSuggest] = useState(false);
  const [booking, setBooking] = useState<{ ref: string } | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [booting, setBooting] = useState(false);
  const [geoPrompt, setGeoPrompt] = useState(false);
  const [geoBusy, setGeoBusy] = useState(false);
  const [geoNote, setGeoNote] = useState<string | null>(null);
  const [geoReady, setGeoReady] = useState(false);
  const [waChecking, setWaChecking] = useState(false);
  const [waReceived, setWaReceived] = useState(false);
  const [waRef, setWaRef] = useState<string | null>(null);
  const started = useRef(false);
  const sentOnce = useRef(false);
  const geoEventSent = useRef<string | null>(null);
  const pollTimer = useRef<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const greeting = config?.assistant.greeting || FALLBACK_GREETING;

  const boot = useCallback(async () => {
    if (started.current) return;
    started.current = true;
    setBooting(true);
    try {
      const existing = attributionTracker.getSessionToken();
      if (existing) {
        try {
          const session = await chatUseCases.resume.execute(existing);
          attributionTracker.setRefCode(session.ref_code);
          setToken(session.session_token);
          setMessages(session.messages);
          setBooting(false);
          return;
        } catch {
          /* expired: start a new one */
        }
      }
      const session = await chatUseCases.start.execute(attributionTracker.captureAttribution(), chatCtx.topic);
      attributionTracker.setSessionToken(session.session_token);
      attributionTracker.setRefCode(session.ref_code);
      setToken(session.session_token);
      setMessages(session.messages.length ? session.messages : [{ id: "g", role: "assistant", content: session.greeting || greeting }]);
    } catch {
      started.current = false;
      setMessages([{ id: "g", role: "assistant", content: greeting }]);
      setError("تعذّر الاتصال الآن. يمكنكِ المتابعة مع الشيخة مباشرة على واتساب.");
    } finally {
      setBooting(false);
    }
  }, [greeting, chatCtx.topic]);

  useEffect(() => {
    if (!open) return;
    attributionTracker.track("chat_open");
    const timer = setTimeout(() => {
      void boot();
      // على الجوال لا نفتح لوحة المفاتيح تلقائياً (كانت تحجب أول رسالة).
      if (typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches) inputRef.current?.focus();
    }, 0);
    return () => clearTimeout(timer);
  }, [open, boot]);

  // إغلاق المحادثة بمفتاح Escape + إيقاف استطلاع وصول واتساب عند الإغلاق.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  useEffect(() => () => {
    if (pollTimer.current) window.clearInterval(pollTimer.current);
  }, []);

  // إن كانت الزائرة شاركت موقعها قبل فتح المحادثة: يُسجَّل الحدث منسوباً للجلسة الجديدة.
  useEffect(() => {
    if (!token) return;
    const g = visitorLocation.get();
    if (!g || geoEventSent.current === token) return;
    geoEventSent.current = token;
    attributionTracker.track("geolocation", {
      target: "geolocation",
      source: "chat_session",
      geo_lat: g.lat,
      geo_lng: g.lng,
      geo_accuracy: g.accuracy,
    });
  }, [token]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, typing, open]);

  // طلب الوصول للموقع الجغرافي مرة واحدة مع فتح المحادثة (بعد جهوز الجلسة ليكون الحدث منسوبًا لها).
  useEffect(() => {
    if (!open || !token) return;
    const stored = visitorLocation.get();
    let decided: string | null = null;
    try {
      decided = sessionStorage.getItem("jw_geo_decision");
    } catch {
      /* ignore */
    }
    if (stored) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setGeoReady(true);
      return;
    }
    let prompted: string | null = null;
    try {
      prompted = sessionStorage.getItem("jw_geo_prompt");
    } catch {
      /* ignore */
    }
    if (decided || prompted || !locationSharer.isSupported()) return;
    const t = setTimeout(() => setGeoPrompt(true), 0);
    return () => clearTimeout(t);
  }, [open, token]);

  async function allowGeo() {
    setGeoBusy(true);
    setGeoNote(null);
    try {
      const prof = visitorProfile.get();
      const pos = await locationSharer.request({
        ...(prof?.firstName ? { first_name: prof.firstName } : {}),
        ...(prof?.nationality ? { nationality: prof.nationality } : {}),
        ...(prof?.gender ? { gender: prof.gender } : {}),
      });
      visitorLocation.save(pos);
      try {
        sessionStorage.setItem("jw_geo_decision", "granted");
      } catch {
        /* ignore */
      }
      setGeoPrompt(false);
      setGeoReady(true);
      setGeoNote(`تم تحديد موقعكِ التقريبي (${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}) — شكراً لثقتكِ.`);
    } catch (e) {
      try {
        sessionStorage.setItem("jw_geo_decision", "denied");
      } catch {
        /* ignore */
      }
      setGeoPrompt(false);
      setGeoNote(e instanceof Error ? e.message : "تعذّر تحديد الموقع الآن.");
    } finally {
      setGeoBusy(false);
    }
  }

  function dismissGeo() {
    try {
      sessionStorage.setItem("jw_geo_decision", "denied");
    } catch {
      /* ignore */
    }
    setGeoPrompt(false);
  }

  // أثناء تولّي الشيخة المحادثة نستعلم عن الردود الجديدة
  useEffect(() => {
    if (!open || !waiting || !token) return;
    const id = setInterval(async () => {
      try {
        const session = await chatUseCases.resume.execute(token);
        setMessages(session.messages);
        if (session.messages[session.messages.length - 1]?.role !== "user") setWaiting(false);
      } catch {
        /* ignore */
      }
    }, 6000);
    return () => clearInterval(id);
  }, [open, waiting, token]);

  const sendText = useCallback(
    async (text: string, tk: string | null = token) => {
      if (!text || !tk || typing) return;
      setError(null);
      setMessages((m) => [...m, { id: `u${Date.now()}`, role: "user", content: text }]);
      setTyping(true);
      if (!sentOnce.current) {
        sentOnce.current = true;
        attributionTracker.track("chat_started");
      }
      try {
        const r = await chatUseCases.send.execute(tk, text);
        setMessages((m) => [...m, ...(r.reply ? [r.reply] : [])]);
        setWaiting(!r.reply);
        if (r.handoff.suggested) setSuggest(true);
        if (r.handoff.booking_ready) {
          setBooking((current) => {
            if (current) return current;
            // إشارة مبكرة لـGoogle: عميلة جاهزة للحجز (GA4: generate_lead) مع رقم الاستشارة لربطها بالتحويل لاحقاً.
            attributionTracker.track("booking_ready", { consultation_id: r.handoff.ref_code });
            attributionTracker.track("generate_lead", { consultation_id: r.handoff.ref_code, lead_source: "chat" });
            return { ref: r.handoff.ref_code };
          });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "حدث خطأ، حاولي مرة أخرى.");
      } finally {
        setTyping(false);
      }
    },
    [token, typing],
  );

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput("");
    await sendText(text);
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
    if (!waConnected) return;
    attributionTracker.track("whatsapp_click", { source: "chat", consultation_id: booking?.ref });
    const win = window.open("", "_blank");
    try {
      if (!token) throw new Error("no session");
      const r = await chatUseCases.handoff.execute(token);
      if (win) win.location.href = r.whatsapp_url;
      else window.location.href = r.whatsapp_url;
      setWaRef(r.ref_code);
      setWaReceived(false);
      setWaChecking(true);
      const currentToken = token;
      const startedAt = Date.now();
      if (pollTimer.current) window.clearInterval(pollTimer.current);
      // نتحقق من الباك-إند أن رسالة واتساب وصلت فعلًا (تُربط المحادثة برقمها المرجعي عند وصول الرسالة).
      pollTimer.current = window.setInterval(async () => {
        try {
          const st = await chatUseCases.handoffStatus.execute(currentToken);
          if (st.whatsapp_received) {
            setWaReceived(true);
            setWaChecking(false);
            if (pollTimer.current) { window.clearInterval(pollTimer.current); pollTimer.current = null; }
            attributionTracker.track("whatsapp_received", { consultation_id: booking?.ref ?? r.ref_code });
          } else if (Date.now() - startedAt > 180000) {
            setWaChecking(false);
            if (pollTimer.current) { window.clearInterval(pollTimer.current); pollTimer.current = null; }
          }
        } catch {
          /* نعيد المحاولة في الدورة التالية */
        }
      }, 4000);
    } catch {
      win?.close();
      setError("تعذّر فتح واتساب الآن، حاولي مرة أخرى بعد قليل.");
    }
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`محادثة مع ${assistantName}`}
      className="fixed inset-0 z-[var(--jw-z-chat)] flex flex-col bg-ivory md:inset-auto md:bottom-6 md:end-6 md:h-[640px] md:max-h-[calc(100dvh-3rem)] md:w-[400px] md:border md:border-ink"
    >
      <header className="flex items-center gap-3 border-b border-line bg-white px-4 py-2.5 text-ink">
        <div className="grid size-11 place-items-center bg-sand text-lg font-semibold text-[#E50046]" aria-hidden="true">
          أ
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold leading-tight">{assistantName}</p>
          <p className="truncate text-sm leading-tight text-ink-soft">مساعدة الشيخة نهلى · أسمعكِ الآن</p>
        </div>
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          aria-label="إغلاق المحادثة"
          className="grid size-11 place-items-center transition-colors hover:bg-sand"
        >
          <XMarkIcon className="size-6" />
        </button>
      </header>

      <div className="flex items-start gap-2 border-b border-line bg-white px-4 py-2.5 text-[0.9rem] leading-snug text-ink-soft">
        <InformationCircleIcon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        <span>{QUIET_NOTE}</span>
      </div>

      {geoPrompt && token && (
        <div className="border-b border-line bg-[#FDF2F4] px-4 py-3 text-[0.9rem] leading-6 text-[#C4003C]" role="region" aria-label="السماح بالوصول للموقع الجغرافي">
          <p className="font-semibold">لو تحبين نكون أقرب منكِ</p>
          <p className="mt-0.5 text-ink-soft">تسمحين للمتصفح يعرف مدينتكِ التقريبية فقط؟ تبقى بيننا للخدمة، ما تُكتب في رسالتكِ، وما تُشارك مع أحد.</p>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={allowGeo} disabled={geoBusy} className="inline-flex min-h-11 flex-1 items-center justify-center bg-[#E50046] px-4 font-semibold text-white transition-colors hover:bg-[#C4003C] disabled:opacity-60">
              {geoBusy ? "جارٍ تحديد الموقع…" : "السماح"}
            </button>
            <button type="button" onClick={dismissGeo} disabled={geoBusy} className="inline-flex min-h-11 flex-1 items-center justify-center border border-line bg-transparent px-4 font-medium text-ink transition-colors hover:bg-sand">
              ليس الآن
            </button>
          </div>
        </div>
      )}
      {geoNote && (
        <p className="border-b border-line bg-white px-4 py-2 text-[0.88rem] text-ink-soft" role="status">
          {geoNote}
        </p>
      )}

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
        {booting && messages.length === 0 && <p className="text-center text-ink-soft">لحظة من فضلك…</p>}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === "user" ? "justify-start" : "justify-end"}`}>
            <div
              className={`max-w-[85%] whitespace-pre-wrap px-4 py-2.5 text-[1.0rem] leading-relaxed ${
                m.role === "user"
                  ? "bg-[#E50046] text-white"
                  : m.role === "owner"
                    ? "border-s-2 border-[#E50046] bg-[#FDF2F4]"
                    : "border border-line bg-[#F1F3F5]"
              }`}
            >
              {m.role === "owner" && <span className="mb-0.5 block text-sm font-semibold text-[#C4003C]">الشيخة نهلى</span>}
              {m.content}
            </div>
          </div>
        ))}
        {typing && (
          <div className="flex justify-end" aria-label="جارٍ الكتابة">
            <div className="flex gap-1 border border-line bg-[#F1F3F5] px-4 py-3.5">
              {[0, 1, 2].map((i) => (
                <span key={i} className="size-2 animate-pulse rounded-full bg-ink-soft" style={{ animationDelay: `${i * 180}ms` }} />
              ))}
            </div>
          </div>
        )}
        {waiting && !typing && <p className="text-center text-[0.95rem] text-ink-soft">سأتابع محادثتك وسيصلك ردّي هنا.</p>}
        {error && (
          <p role="alert" className="border-s-2 border-[#E50046] bg-[#FDF2F4] px-3 py-2 text-[0.93rem] text-[#C4003C]">
            {error}
          </p>
        )}
        <div ref={endRef} />
      </div>

      <div className="border-t border-ink bg-paper px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        {booking && (
          <p className="mb-2 border-s-2 border-ink bg-[#f4f3f0] px-3 py-2 text-center text-[0.93rem] text-ink">
            استشارتكِ جاهزة رقم الاستشارة: <b dir="ltr" className="font-semibold">{booking.ref}</b>
          </p>
        )}
        {waReceived && (
          <p role="status" className="mb-2 flex items-center justify-center gap-2 bg-ink px-3 py-2 text-center text-[0.93rem] font-semibold text-white">
            <CheckCircleIcon className="size-5 shrink-0" aria-hidden="true" />
            وصلت رسالتكِ للشيخة على واتساب
            {waRef ? <span dir="ltr" className="font-normal opacity-80">({waRef})</span> : null}
          </p>
        )}
        {!waReceived && waChecking && (
          <p role="status" className="mb-2 border-s-2 border-ink bg-[#f4f3f0] px-3 py-2 text-center text-[0.88rem] leading-6 text-ink-soft">
            بانتظار وصول رسالتكِ على واتساب… أرسلي الرسالة التي فُتحت هناك وسيظهر التأكيد هنا تلقائياً.
          </p>
        )}
        {geoReady && (
          <p className="mb-2 flex items-center justify-center gap-1.5 text-center text-[0.83rem] text-ink-soft">
            <MapPinIcon className="size-4 shrink-0 text-[#C4003C]" aria-hidden="true" />
            موقعكِ التقريبي يوصل للإدارة مع رسالتكِ لحظة إرسالها على واتساب.
          </p>
        )}
        {!waConnected && (
          <p className="mb-2 border-s-2 border-[#E50046] bg-[#FDF2F4] px-3 py-2 text-center text-[0.83rem] leading-6 text-[#C4003C]">
            واتساب الشيخة غير متصل الآن — أزرار واتساب موقوفة مؤقتاً، وتقدرين تكمّلين هنا في المحادثة وستصل رسالتكِ فور عودة الاتصال.
          </p>
        )}
        <button
          type="button"
          onClick={goWhatsApp}
          disabled={!waConnected}
          aria-disabled={!waConnected}
          className={`mb-2.5 inline-flex min-h-[var(--jw-control-h)] w-full items-center justify-center gap-2 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
            suggest || booking
              ? "bg-[#E50046] text-white hover:bg-[#C4003C]"
              : "border border-line bg-transparent text-ink hover:bg-sand"
          }`}
        >
          <WhatsAppIcon />
          {!waConnected ? "واتساب غير متاح مؤقتاً" : booking ? `ثبّتي استشارتكِ على واتساب · ${booking.ref}` : "تابعي مع الشيخة على واتساب"}
        </button>
        <form onSubmit={submit} className="flex items-end gap-2">
          <label htmlFor="chat-input" className="sr-only">
            رسالتك
          </label>
          <textarea
            id="chat-input"
            ref={inputRef}
            rows={1}
            value={input}
            maxLength={1000}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void submit();
              }
            }}
            placeholder="اكتبي رسالتك هنا…"
            className="max-h-32 min-h-[var(--jw-control-h)] flex-1 resize-none border border-line bg-white px-4 py-3 text-[1.02rem] leading-snug placeholder:text-ink-muted focus:border-ink focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || typing || !token}
            aria-label="إرسال"
            className="grid size-[var(--jw-control-h)] shrink-0 place-items-center bg-[#E50046] text-white transition-colors hover:bg-[#C4003C] disabled:opacity-40"
          >
            <PaperAirplaneIcon className="size-6 -scale-x-100" />
          </button>
        </form>
      </div>
    </div>
  );
}
