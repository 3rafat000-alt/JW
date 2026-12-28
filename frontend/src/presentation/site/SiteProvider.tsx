"use client";

import Script from "next/script";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { PublicConfig } from "@/domain/chat/Chat";
import type { ConsentState } from "@/domain/tracking/Tracking";
import { assistantDisplayName } from "@/domain/brand/Brand";
import { API_BASE_URL, attributionTracker, chatUseCases, consentManager, getPublicConfig, getWhatsappStatus, presenceTracker, visitorLocation, visitorProfile } from "@/infrastructure/container";
import ChatWidget from "@/presentation/chat/ChatWidget";
import ConsentBanner from "@/presentation/site/ConsentBanner";
import ReturningBanner from "@/presentation/site/ReturningBanner";
import StickyBar from "@/presentation/site/StickyBar";
import VisitorGeoPrompt from "@/presentation/site/VisitorGeoPrompt";

export type ChatContextValue = {
  topic?: string;
  starter?: string;
  nonce: number;
};

type SiteContextValue = {
  waUrl: (text?: string) => string | null;
  /** يفتح واتساب مع مرجع المحادثة (يُنشئ محادثة خفيفة إن لم تكن موجودة) ليكمل التتبع حتى أول رسالة واتساب. */
  openWhatsApp: (source: string, text?: string) => Promise<void>;
  waDisplay: string | null;
  /** واتساب متصل الآن؟ عند الانقطاع تُعطَّل كل أزرار واتساب ويُخفى الرقم. الافتراضي false (آمن) قبل أول فحص. */
  waConnected: boolean;
  chatCtx: ChatContextValue;
  openChat: (source?: string, opts?: { topic?: string; starter?: string }) => void;
  config: PublicConfig | null;
  assistantName: string;
};

const SiteContext = createContext<SiteContextValue | null>(null);

export function useSite(): SiteContextValue {
  const value = useContext(SiteContext);
  if (!value) throw new Error("SiteProvider is missing");
  return value;
}

// الرقم الاحتياطي هو رقم المجلس المنشور في الإعدادات، ليظهر زر واتساب حقيقيًا من أول رسم قبل وصول /public/config.
const ENV_WA = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "212787474293";
const ENV_GTM = process.env.NEXT_PUBLIC_GTM_ID ?? "";
const DEFAULT_WA_TEXT = "السلام عليكم، أودّ الاستفسار عن جلسة استشارة.";
const SCROLL_MARKS = [25, 50, 75, 100];

export default function SiteProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<PublicConfig | null>(null);
  const [waConnected, setWaConnected] = useState(false);
  const [waLiveNumber, setWaLiveNumber] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [consentReady, setConsentReady] = useState(false);
  const [consent, setConsent] = useState<ConsentState | null>(null);
  const [chatCtx, setChatCtx] = useState<ChatContextValue>({ nonce: 0 });

  // الافتراضي «مرفوض» يجب أن يسبق تحميل GTM (Consent Mode v2)، ولا يُحمَّل GTM إلا بعد موافقة صريحة.
  useEffect(() => {
    const timer = setTimeout(() => {
      consentManager.init();
      setConsent(consentManager.current());
      setConsentReady(true);
    }, 0);
    const onConsent = (e: Event) => setConsent((e as CustomEvent<ConsentState>).detail);
    window.addEventListener("jw:consent", onConsent);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("jw:consent", onConsent);
    };
  }, []);

  useEffect(() => {
    attributionTracker.captureAttribution();
    // نبدأ نبضة الحضور أولاً حتى يُنشأ معرّف جلسة المتصفح العشوائي وتُربط به كل أحداث الصفحة.
    const stopPresence = presenceTracker.start();
    attributionTracker.track("page_view", { page_path: window.location.pathname });
    getPublicConfig.execute()
      .then((c) => {
        setConfig(c);
        if (c.whatsapp) setWaConnected(c.whatsapp.connected);
        if (c.whatsapp_number) setWaLiveNumber(c.whatsapp_number);
      })
      .catch(() => {});

    // فحص حي لحالة واتساب: عند الانقطاع يُخفى الرقم فوراً وتُعطَّل الأزرار، وعند العودة تُفعَّل من جديد.
    const refreshWa = () => {
      if (document.visibilityState !== "visible") return;
      getWhatsappStatus.execute()
        .then((s) => {
          setWaConnected(s.connected);
          setWaLiveNumber(s.connected ? s.whatsapp_number : null);
        })
        .catch(() => {});
    };
    refreshWa();
    const waTimer = window.setInterval(refreshWa, 15000);
    document.addEventListener("visibilitychange", refreshWa);

    const hit = new Set<number>();
    const onScroll = () => {
      const h = document.documentElement;
      const pct = Math.round(((h.scrollTop + window.innerHeight) / h.scrollHeight) * 100);
      for (const mark of SCROLL_MARKS) {
        if (pct >= mark && !hit.has(mark)) {
          hit.add(mark);
          attributionTracker.track("scroll_depth", { percent: mark, page_path: window.location.pathname });
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", refreshWa);
      window.clearInterval(waTimer);
      stopPresence();
    };
  }, []);

  // الرقم متاح فقط والجسر متصل؛ عند الانقطاع لا رقم ولا رابط واتساب إطلاقاً.
  const number = waConnected ? (waLiveNumber || config?.whatsapp_number || ENV_WA).replace(/\D/g, "") : "";
  const gtm = config?.tracking.gtm_id || ENV_GTM;

  // ملاحظة: الإحداثيات لا تُكتب في نص رسالة واتساب؛ تُحفظ في الخادم وتُرسل للمالكة مع رسالة وصول الزبونة على واتساب.
  const waUrl = useCallback(
    (text = DEFAULT_WA_TEXT) => (number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : null),
    [number],
  );

  /** يضمن وجود محادثة/مرجع (JW-XXXXXX) لربط نقرة واتساب بجلستها على الموقع. */
  const ensureRefCode = useCallback(async (): Promise<string | null> => {
    const token = attributionTracker.getSessionToken();
    const known = attributionTracker.getRefCode();
    if (token && known) return known;
    if (token) {
      try {
        const session = await chatUseCases.resume.execute(token);
        attributionTracker.setRefCode(session.ref_code);
        return session.ref_code;
      } catch {
        /* expired — نُنشئ محادثة جديدة */
      }
    }
    try {
      const session = await chatUseCases.start.execute(attributionTracker.captureAttribution(), chatCtx.topic);
      attributionTracker.setSessionToken(session.session_token);
      attributionTracker.setRefCode(session.ref_code);
      return session.ref_code;
    } catch {
      return null;
    }
  }, [chatCtx.topic]);

  const openWhatsApp = useCallback(
    async (source: string, text = DEFAULT_WA_TEXT) => {
      if (!waConnected || !number) return;
      // نفتح النافذة فوراً (قبل أي انتظار) حتى لا يمنعها المتصفح.
      const win = window.open("", "_blank");
      try {
        // نضمن وجود جلسة موقع (مرتبطة بالإسناد والإحداثيات) ثم نسجّل «نية واتساب» في الخادم.
        // لا نضيف أي نص أو رمز داخل رسالة الزائرة: الربط يتم بالخادم عند وصول أول رسالة واتساب.
        await ensureRefCode();
        const token = attributionTracker.getSessionToken();
        if (token) {
          const visitorId = (() => {
            try { return sessionStorage.getItem("jw_visitor"); } catch { return null; }
          })();
          const geo = visitorLocation.get();
          const profile = visitorProfile.get();
          const payload = {
            session_token: token,
            ...(visitorId ? { visitor_id: visitorId } : {}),
            ...(geo ? { geo_lat: geo.lat, geo_lng: geo.lng, ...(geo.accuracy != null ? { geo_accuracy: geo.accuracy } : {}) } : {}),
            ...(profile?.firstName ? { first_name: profile.firstName } : {}),
            ...(profile?.nationality ? { nationality: profile.nationality } : {}),
            ...(profile?.gender ? { gender: profile.gender } : {}),
            page_path: window.location.pathname,
          };
          try {
            await fetch(`${API_BASE_URL}/public/whatsapp-intent`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
              keepalive: true,
            });
          } catch {
            /* لا نمنع فتح واتساب إذا فشل تسجيل النية */
          }
        }
        const url = waUrl(text);
        if (!url) throw new Error("no number");
        attributionTracker.track("whatsapp_click", { source });
        if (win) win.location.href = url;
        else window.location.href = url;
      } catch {
        win?.close();
        const url = waUrl(text);
        if (url) window.location.href = url;
      }
    },
    [number, waConnected, ensureRefCode, waUrl],
  );

  const openWhatsAppFromPrompt = useCallback(() => {
    void openWhatsApp("visit_prompt");
  }, [openWhatsApp]);

  const openChat = useCallback((source = "cta", opts?: { topic?: string; starter?: string }) => {
    attributionTracker.track("cta_click", { target: "chat", source });
    setChatCtx((current) => ({
      topic: opts?.topic ?? current.topic,
      starter: opts?.starter,
      nonce: current.nonce + 1,
    }));
    setChatOpen(true);
  }, []);

  const waDisplay = number ? `+${number}` : null;
  const assistantName = assistantDisplayName(config?.assistant.name);

  const value = useMemo(
    () => ({ waUrl, openWhatsApp, waDisplay, waConnected, openChat, chatCtx, config, assistantName }),
    [waUrl, openWhatsApp, waDisplay, waConnected, openChat, chatCtx, config, assistantName],
  );

  return (
    <SiteContext.Provider value={value}>
      {gtm && consentReady && consent === "granted" && (
        <Script id="gtm" strategy="afterInteractive">{`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtm}');`}</Script>
      )}
      {children}
      <StickyBar />
      <ConsentBanner />
      <ReturningBanner />
      <VisitorGeoPrompt onOpenWhatsApp={openWhatsAppFromPrompt} />
      <ChatWidget open={chatOpen} onOpenChange={setChatOpen} />
    </SiteContext.Provider>
  );
}
