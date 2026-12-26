import { countrySlugs, countrySlugMetadata, countrySlugPage } from "@/presentation/site/countryRoute";

export const dynamicParams = false;
export const generateStaticParams = countrySlugs;
export const generateMetadata = countrySlugMetadata("u");
export default countrySlugPage("u");
