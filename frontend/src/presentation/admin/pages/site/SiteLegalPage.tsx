"use client";

import { SITE_LEGAL_PAGE } from "@/presentation/admin/cms/sections";
import { useSiteContent } from "@/presentation/admin/cms/useSiteContent";
import { CmsEditorPage } from "@/presentation/admin/cms/CmsEditor";

export default function SiteLegalPage() {
  const store = useSiteContent();
  return <CmsEditorPage def={SITE_LEGAL_PAGE} store={store} />;
}
