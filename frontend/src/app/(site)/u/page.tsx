import CountryPage, { countryMetadata } from "@/presentation/site/CountryPage";

export const metadata = countryMetadata("u");

export default function UaePage() {
  return <CountryPage country="u" />;
}
