import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CountryKey } from "@/content/gulf";
import { SITE_CONTENT_DEFAULTS } from "@/content/siteDefaults";
import { getSiteContent } from "@/infrastructure/content/siteContent";
import CountryLanding from "@/presentation/site/CountryLanding";

/** معاملات المسارات الثابتة لكل الأبواب (16 باباً) لكل دولة. */
export function countrySlugs() {
  return SITE_CONTENT_DEFAULTS.services.landings.map((l) => ({ slug: l.slug }));
}

export function countrySlugMetadata(country: CountryKey) {
  return async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params;
    const c = await getSiteContent();
    const landing = c.services.landings.find((l) => l.slug === slug);
    if (!landing) return {};
    return {
      title: `${landing.metaTitle} | ${c.gulf[country].name}`,
      description: `${landing.metaDescription} — مجلس خاص للنساء في ${c.gulf[country].name} مع الشيخة نهلى آل شامان.`,
      alternates: { canonical: `/${country}/${slug}` },
    };
  };
}

export function countrySlugPage(country: CountryKey) {
  return async function Page({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const c = await getSiteContent();
    const landing = c.services.landings.find((l) => l.slug === slug);
    if (!landing) notFound();
    return <CountryLanding country={country} landing={landing} content={c} />;
  };
}
