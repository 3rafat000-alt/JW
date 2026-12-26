"use client";

import Script from "next/script";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { PublicConfig } from "@/domain/chat/Chat";
import { assistantDisplayName } from "@/domain/brand/Brand";
import { attributionTracker, consentManager, getPublicConfig, presenceTracker, visitorLocation } from "@/infrastructure/container";
import { VisitorLocation, type StoredGeo } from "@/application/tracking/VisitorLocation";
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
  waDisplay: string | null;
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
  const [chatOpen, setChatOpen] = useState(false);
  const [consentReady, setConsentReady] = useState(false);
  const [chatCtx, setChatCtx] = useState<ChatContextValue>({ nonce: 0 });
  const [geo, setGeo] = useState<StoredGeo | null>(null);

  useEffect(() => {
    const stored = visitorLocation.get();
    if (stored) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setGeo(stored);
    }
  }, []);

  // الافتراضي «مرفوض» يجب أن يسبق تحميل GTM (Consent Mode v2).
  useEffect(() => {
    const timer = setTimeout(() => {
      consentManager.init();
      setConsentReady(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    attributionTracker.captureAttribution();
    attributionTracker.track("page_view", { page_path: window.location.pathname });
    getPublicConfig.execute().then(setConfig).catch(() => {});
    const stopPresence = presenceTracker.start();

    const hit = new Set<number>();
    const onScroll = () => {
      const h = document.documentElement;
      const pct = Math.round(((h.scrollTop + window.innerHeight) / h.scrollHeight) * 100);
      for (const mark of SCROLL_MARKS) {
        if (pct >= mark && !hit.has(mark)) {
          hit.add(mark);
          attributionTracker.track("scroll_depth", { percent: mark });
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      stopPresence();
    };
  }, []);

  const number = (config?.whatsapp_number || ENV_WA).replace(/\D/g, "");
  const gtm = config?.tracking.gtm_id || ENV_GTM;

  const waUrl = useCallback(
    (text = DEFAULT_WA_TEXT) => {
      if (!number) return null;
      // إن سمحت الزائرة بالموقع: تُرفق الإحداثيات تلقائياً مع أي رسالة واتساب.
      const body = geo && !text.includes("maps.google") ? `${text}\n${VisitorLocation.whatsappLine(geo)}` : text;
      return `https://wa.me/${number}?text=${encodeURIComponent(body)}`;
    },
    [number, geo],
  );

  const openWhatsAppWithGeo = useCallback(
    (g: StoredGeo) => {
      const url = waUrl(`${DEFAULT_WA_TEXT}\n${VisitorLocation.whatsappLine(g)}`);
      if (!url) return;
      attributionTracker.track("whatsapp_click", { source: "visit_prompt" });
      window.open(url, "_blank", "noopener,noreferrer");
    },
    [waUrl],
  );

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
    () => ({ waUrl, waDisplay, openChat, chatCtx, config, assistantName }),
    [waUrl, waDisplay, openChat, chatCtx, config, assistantName],
  );

  return (
    <SiteContext.Provider value={value}>
      {gtm && consentReady && (
        <Script id="gtm" strategy="afterInteractive">{`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtm}');`}</Script>
      )}
      {children}
      <StickyBar />
      <ConsentBanner />
      <ReturningBanner />
      <VisitorGeoPrompt onSaved={setGeo} onOpenWhatsApp={openWhatsAppWithGeo} />
      <ChatWidget open={chatOpen} onOpenChange={setChatOpen} />
    </SiteContext.Provider>
  );
}
