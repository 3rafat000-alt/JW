import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";

const plex = IBM_Plex_Sans_Arabic({
  variable: "--font-plex",
  subsets: ["arabic", "latin"],
  // الموقع العام يستخدم 400/500/600 فقط؛ 300 و700 لم تعد تُحمَّل هنا (700 للوحة التحكم، انظر admin/layout.tsx).
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "جواهر آل بندر | هلا والله فيج.. قولي لي شو اللي مضايقكِ",
  description:
    "استشارة روحانية بهدوء وسرّية: فك السحر والعين، عودة المودّة، رجوع الزوج، وتيسير الزواج بالرقية الشرعية والأسباب المشروعة. بلا وعود ولا ضغط.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, "noimageindex": true } },
};

export const viewport: Viewport = { themeColor: "#fcfaf6" };

const GTM_ID = "GTM-5BRZFF67";
const gtmHead = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={plex.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: gtmHead }} />
      </head>
      <body className="min-h-dvh">
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        {children}
      </body>
    </html>
  );
}