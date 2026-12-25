import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["jw.local"],
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/brand/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
      { source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, nosnippet" }] },
    ];
  },
};

export default nextConfig;
