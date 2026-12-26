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
  title: "نهلى آل شامان | هلا والله فيج.. قولي لي شو اللي مضايقكِ",
  description:
    "استشارة روحانية بهدوء وسرّية: فك السحر والعين، عودة المودّة، رجوع الزوج، وتيسير الزواج بالرقية الشرعية والأسباب المشروعة. بلا وعود ولا ضغط.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, "noimageindex": true } },
};

export const viewport: Viewport = { themeColor: "#fcfaf6" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={plex.variable}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
