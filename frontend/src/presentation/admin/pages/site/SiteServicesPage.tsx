"use client";

import { SITE_SERVICES_PAGE } from "@/presentation/admin/cms/sections";
import { useSiteContent } from "@/presentation/admin/cms/useSiteContent";
import { CmsEditorPage } from "@/presentation/admin/cms/CmsEditor";

export default function SiteServicesPage() {
  const store = useSiteContent();
  return <CmsEditorPage def={SITE_SERVICES_PAGE} store={store} />;
}
