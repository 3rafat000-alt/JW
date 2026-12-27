export const dynamic = "force-dynamic";

import CountryPage, { countryMetadata } from "@/presentation/site/CountryPage";

export const generateMetadata = countryMetadata("k");

export default function KuwaitPage() {
  return <CountryPage country="k" />;
}
