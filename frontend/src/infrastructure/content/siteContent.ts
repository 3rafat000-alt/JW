import http from "node:http";
import https from "node:https";
import { cache } from "react";
import { mergeContent, SITE_CONTENT_DEFAULTS, type SiteContent } from "@/content/siteDefaults";

/**
 * قراءة محتوى الموقع (CMS) من الخادم وقت كل طلب.
 * في الإنتاج يصل إلى الـ edge الداخلي (http://edge:8080) مع Host العام؛ في التطوير يقبل JW_CMS_URL.
 * أي فشل شبكة يعيد النصوص الافتراضية دون تعطيل الصفحة.
 */
type PublicConfigShape = { content?: unknown };

function endpoint(): { url: URL; host: string } | null {
  const raw =
    process.env.JW_CMS_URL ||
    (process.env.NODE_ENV === "production" ? "http://edge:8080" : "http://127.0.0.1:8000");
  const host = process.env.JW_CMS_HOST || "jw.zanjour.com";
  try {
    return { url: new URL(raw), host };
  } catch {
    return null;
  }
}

function fetchConfig(): Promise<PublicConfigShape | null> {
  const target = endpoint();
  if (!target) return Promise.resolve(null);
  const { url, host } = target;
  const mod = url.protocol === "https:" ? https : http;
  const basePath = url.pathname === "/" ? "" : url.pathname.replace(/\/+$/, "");
  return new Promise((resolve) => {
    const req = mod.get(
      {
        protocol: url.protocol,
        hostname: url.hostname,
        port: url.port || (url.protocol === "https:" ? 443 : 80),
        path: `${basePath}/api/public/config`,
        headers: { Host: host, Accept: "application/json" },
      },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          resolve(null);
          return;
        }
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk: string) => {
          body += chunk;
        });
        res.on("end", () => {
          try {
            resolve(JSON.parse(body) as PublicConfigShape);
          } catch {
            resolve(null);
          }
        });
      },
    );
    req.setTimeout(1500, () => {
      req.destroy();
      resolve(null);
    });
    req.on("error", () => resolve(null));
  });
}

let cachedAt = 0;
let cachedOverrides: unknown = null;

export const getSiteContent = cache(async (): Promise<SiteContent> => {
  const now = Date.now();
  if (now - cachedAt > 10000) {
    const cfg = await fetchConfig();
    cachedOverrides = cfg?.content ?? null;
    cachedAt = now;
  }
  return mergeContent(SITE_CONTENT_DEFAULTS, cachedOverrides);
});
