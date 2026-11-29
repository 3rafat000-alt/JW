import type { MetadataRoute } from "next";
import { landings } from "@/content/landing";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://jw.zanjour.com";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${BASE}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/s`, changeFrequency: "weekly", priority: 0.9 },
    ...landings.map((l) => ({ url: `${BASE}/s/${l.slug}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: `${BASE}/privacy`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
