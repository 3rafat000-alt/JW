"use client";

import { SITE_HOME_PAGE } from "@/presentation/admin/cms/sections";
import { useSiteContent } from "@/presentation/admin/cms/useSiteContent";
import { CmsEditorPage } from "@/presentation/admin/cms/CmsEditor";

export default function SiteHomePage() {
  const store = useSiteContent();
  return <CmsEditorPage def={SITE_HOME_PAGE} store={store} />;
}
