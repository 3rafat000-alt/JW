"use client";

import { SITE_SERVICES_PAGE } from "@/presentation/admin/cms/sections";
import { useSiteContent } from "@/presentation/admin/cms/useSiteContent";
import { CmsEditorPage } from "@/presentation/admin/cms/CmsEditor";

export default function SiteServicesPage() {
  const store = useSiteContent();
  const landings = store.ready ? store.content.services.landings : [];
  const preamble = landings.length ? (
    <nav aria-label="القفز إلى باب" className="mb-5 flex flex-wrap gap-1.5">
      {landings.map((l, i) => (
        <button
          key={i}
          type="button"
          onClick={() => document.getElementById(`cms-item-services-landings-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
          className="inline-flex min-h-11 items-center border border-line bg-paper px-3 text-[13px] font-medium text-ink-soft transition-colors hover:border-ink hover:text-ink"
        >
          {i + 1}. {l.title}
        </button>
      ))}
    </nav>
  ) : undefined;
  return <CmsEditorPage def={SITE_SERVICES_PAGE} store={store} preamble={preamble} />;
}
