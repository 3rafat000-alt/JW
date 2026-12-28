"use client";

import { SITE_FAQS_PAGE } from "@/presentation/admin/cms/sections";
import { useSiteContent } from "@/presentation/admin/cms/useSiteContent";
import { CmsEditorPage } from "@/presentation/admin/cms/CmsEditor";

export default function SiteFaqsPage() {
  const store = useSiteContent();
  return <CmsEditorPage def={SITE_FAQS_PAGE} store={store} />;
}
