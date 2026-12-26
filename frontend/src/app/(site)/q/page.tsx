import CountryPage, { countryMetadata } from "@/presentation/site/CountryPage";

export const metadata = countryMetadata("q");

export default function QatarPage() {
  return <CountryPage country="q" />;
}
