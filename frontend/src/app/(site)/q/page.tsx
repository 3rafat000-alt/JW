export const dynamic = "force-dynamic";

import CountryPage, { countryMetadata } from "@/presentation/site/CountryPage";

export const generateMetadata = countryMetadata("q");

export default function QatarPage() {
  return <CountryPage country="q" />;
}
