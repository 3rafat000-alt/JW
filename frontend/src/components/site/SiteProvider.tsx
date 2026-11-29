"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import Script from "next/script";
import { getConfig, type PublicConfig } from "@/lib/api";
import { captureAttribution, startPresence, track } from "@/lib/tracking";
import ChatWidget from "@/components/chat/ChatWidget";
import StickyBar from "./StickyBar";
import ConsentBanner from "./ConsentBanner";
import ReturningBanner from "./ReturningBanner";
import { initConsent } from "@/lib/consent";

type Ctx = {
  waUrl: (text?: string) => string | null;
  /** رقم واتساب للعرض (+الرمز…) أو null */
  waDisplay: string | null;
  /** سياق فتح المحادثة: موضوع الصفحة وسؤال جاهز يُرسَل تلقائياً (nonce يتغيّر مع كل فتح) */
  chatCtx: { topic?: string; starter?: string; nonce: number };
  openChat: (source?: string, opts?: { topic?: string; starter?: string }) => void;
  config: PublicConfig | null;
};
const SiteCtx = createContext<Ctx | null>(null);

export function useSite() {
  const c = useContext(SiteCtx);
  if (!c) throw new Error("SiteProvider missing");
  return c;
}

const ENV_WA = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "";
const ENV_GTM = process.env.NEXT_PUBLIC_GTM_ID ?? "";

export default function SiteProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<PublicConfig | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [consentReady, setConsentReady] = useState(false);

  // الافتراضي «مرفوض» يجب أن يسبق تحميل GTM (Consent Mode v2).
  useEffect(() => {
    const t = setTimeout(() => { initConsent(); setConsentReady(true); }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    captureAttribution();
    track("page_view", { page_path: window.location.pathname });
    getConfig().then(setConfig).catch(() => {});
    const stopPresence = startPresence();

    const marks = [25, 50, 75, 100];
    const hit = new Set<number>();
    const onScroll = () => {
      const h = document.documentElement;
      const pct = Math.round(((h.scrollTop + window.innerHeight) / h.scrollHeight) * 100);
      for (const m of marks) if (pct >= m && !hit.has(m)) { hit.add(m); track("scroll_depth", { percent: m }); }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); stopPresence(); };
  }, []);

  const number = (config?.whatsapp_number || ENV_WA).replace(/\D/g, "");
  const gtm = config?.tracking.gtm_id || ENV_GTM;

  const waUrl = useCallback(
    (text = "السلام عليكم، أودّ الاستفسار عن جلسة استشارة.") =>
      number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : null,
    [number],
  );
  const [chatCtx, setChatCtx] = useState<{ topic?: string; starter?: string; nonce: number }>({ nonce: 0 });
  const openChat = useCallback((source = "cta", opts?: { topic?: string; starter?: string }) => {
    track("cta_click", { target: "chat", source });
    setChatCtx((c) => ({ topic: opts?.topic ?? c.topic, starter: opts?.starter, nonce: c.nonce + 1 }));
    setChatOpen(true);
  }, []);

  const waDisplay = number ? `+${number}` : null;
  const value = useMemo(() => ({ waUrl, waDisplay, openChat, chatCtx, config }), [waUrl, waDisplay, openChat, chatCtx, config]);

  return (
    <SiteCtx.Provider value={value}>
      {gtm && consentReady && (
        <Script id="gtm" strategy="afterInteractive">{`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtm}');`}</Script>
      )}
      {children}
      <StickyBar />
      <ConsentBanner />
      <ReturningBanner />
      <ChatWidget open={chatOpen} onOpenChange={setChatOpen} />
    </SiteCtx.Provider>
  );
}
