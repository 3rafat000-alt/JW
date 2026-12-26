import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import { AdminShell } from "@/presentation/admin/shell";
import "@/presentation/styles/admin.css";

// اللوحة تستخدم الوزن 700 (شعار الشريط الجانبي)؛ لا يُحمَّل مسبقاً ولا يصل للموقع العام.
const plexAdmin = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["300", "700"], // 400/500/600 تأتي من الـ layout الجذري (نفس اسم العائلة فتُدمج الأوجه)
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "مساحة جواهر | لوحة التحكم",
  robots: { index: false, follow: false },
  manifest: "/admin/manifest.webmanifest",
  icons: { icon: "/admin-icons/icon-192.png", apple: "/admin-icons/icon-192.png" },
  appleWebApp: { capable: true, title: "مساحة جواهر", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#2f5d50" };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${plexAdmin.className} admin-root`}>
      <AdminShell>{children}</AdminShell>
    </div>
  );
}
