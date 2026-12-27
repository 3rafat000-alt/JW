import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const SITE_TITLE = "نهلى آل شامان | هلا والله فيج.. قولي لي شو اللي مضايقكِ";
const SITE_DESCRIPTION =
  "استشارة روحانية بهدوء وسرّية: فك السحر والعين، عودة المودّة، رجوع الزوج، وتيسير الزواج بالرقية الشرعية والأسباب المشروعة. بلا وعود ولا ضغط.";

export const metadata: Metadata = {
  metadataBase: new URL("https://jw.zanjour.com"),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: "نهلى آل شامان",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, "noimageindex": true } },
  openGraph: {
    type: "website",
    locale: "ar_AR",
    siteName: "نهلى آل شامان",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [{ url: "/brand/portrait-nahla.jpg", width: 1199, height: 1312, alt: "الشيخة نهلى آل شامان" }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/brand/portrait-nahla.jpg"],
  },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
