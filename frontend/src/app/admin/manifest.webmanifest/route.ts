/** بيان تطبيق اللوحة (PWA): يُثبَّت على أندرويد كتطبيق مستقل نطاقه /admin فقط. */
export const dynamic = "force-static";

export function GET() {
  const manifest = {
    id: "/admin",
    name: "مساحة نهلى آل شامان",
    short_name: "مساحة نهلى",
    description: "لوحة إدارة نهلى آل شامان: المحادثات والزوار والإحالات والإشعارات.",
    start_url: "/admin",
    scope: "/admin",
    display: "standalone",
    orientation: "portrait",
    lang: "ar",
    dir: "rtl",
    background_color: "#fcfaf6",
    theme_color: "#2f5d50",
    icons: [
      { src: "/admin-icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/admin-icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/admin-icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return new Response(JSON.stringify(manifest), {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
