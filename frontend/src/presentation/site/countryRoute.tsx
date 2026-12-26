import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GULF, type CountryKey } from "@/content/gulf";
import { landingBySlug, landings } from "@/content/services";
import CountryLanding from "@/presentation/site/CountryLanding";

/** معاملات المسارات الثابتة لكل الأبواب (15 بابًا) لكل دولة. */
export function countrySlugs() {
  return landings.map((l) => ({ slug: l.slug }));
}

export function countrySlugMetadata(country: CountryKey) {
  return async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params;
    const landing = landingBySlug(slug);
    if (!landing) return {};
    return {
      title: `${landing.metaTitle} | ${GULF[country].name}`,
      description: `${landing.metaDescription} — مجلس خاص للنساء في ${GULF[country].name} مع الشيخة نهلى آل شامان.`,
      alternates: { canonical: `/${country}/${slug}` },
    };
  };
}

export function countrySlugPage(country: CountryKey) {
  return async function Page({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const landing = landingBySlug(slug);
    if (!landing) notFound();
    return <CountryLanding country={country} landing={landing} />;
  };
}
