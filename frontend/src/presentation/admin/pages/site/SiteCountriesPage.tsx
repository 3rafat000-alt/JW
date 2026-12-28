"use client";

import { SITE_COUNTRIES_PAGE } from "@/presentation/admin/cms/sections";
import { useSiteContent } from "@/presentation/admin/cms/useSiteContent";
import { CmsEditorPage } from "@/presentation/admin/cms/CmsEditor";

export default function SiteCountriesPage() {
  const store = useSiteContent();
  return <CmsEditorPage def={SITE_COUNTRIES_PAGE} store={store} />;
}
