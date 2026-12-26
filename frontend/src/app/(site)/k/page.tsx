import CountryPage, { countryMetadata } from "@/presentation/site/CountryPage";

export const metadata = countryMetadata("k");

export default function KuwaitPage() {
  return <CountryPage country="k" />;
}
