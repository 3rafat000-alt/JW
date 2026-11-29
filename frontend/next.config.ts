import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["jw.local"],
  poweredByHeader: false,
  async headers() {
    // ملفات /brand ثابتة الأسماء وغير مُبصَمة؛ أسبوع + إعادة تحقق في الخلفية (ملفات _next/static مُبصَمة ودائمة أصلاً).
    return [{ source: "/brand/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] }];
  },
};

export default nextConfig;
