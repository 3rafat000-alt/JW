"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowTopRightOnSquareIcon, MagnifyingGlassIcon, PencilSquareIcon } from "@heroicons/react/24/outline";
import { SITE_CONTENT_DEFAULTS, flattenContent } from "@/content/siteDefaults";
import { ALL_CMS_SECTIONS, SITE_PAGES } from "@/presentation/admin/cms/sections";
import { useSiteContent } from "@/presentation/admin/cms/useSiteContent";
import { fieldLabel } from "@/presentation/admin/cms/CmsEditor";
import { Badge, Card, ErrorState, LoadingBlock, PageHeader, inputCls } from "@/presentation/admin/primitives";

export default function SiteOverviewPage() {
  const store = useSiteContent();
  const [query, setQuery] = useState("");
  const q = query.trim();

  const defaultLeaves = useMemo(() => new Map(flattenContent(SITE_CONTENT_DEFAULTS).map((l) => [l.path, l.value])), []);
  const allLeaves = useMemo(() => (store.ready ? flattenContent(store.content) : []), [store.ready, store.content]);
  const changedFromDefault = useMemo(
    () => allLeaves.filter((l) => defaultLeaves.get(l.path) !== l.value),
    [allLeaves, defaultLeaves],
  );

  const inSection = (path: string, sectionPath: string) => path === sectionPath || path.startsWith(`${sectionPath}.`);
  const pageChanged = (pageId: string) =>
    changedFromDefault.filter((l) => ALL_CMS_SECTIONS.some((s) => s.page.id === pageId && inSection(l.path, s.path))).length;
  const pageFields = (pageId: string) =>
    allLeaves.filter((l) => ALL_CMS_SECTIONS.some((s) => s.page.id === pageId && inSection(l.path, s.path))).length;

  const visibleChanged = q
    ? changedFromDefault.filter((l) => l.value.includes(q) || fieldLabel(l.path).includes(q))
    : changedFromDefault;

  if (store.loading && !store.ready) return <LoadingBlock label="جارٍ قراءة محتوى الموقع…" />;
  if (store.error || !store.ready) return <ErrorState message={store.error ?? "تعذّر التحميل"} onRetry={store.reload} />;

  return (
    <>
      <PageHeader
        eyebrow="الموقع والمحتوى"
        title="نظرة عامة على الموقع"
        subtitle="كل كلمة على الموقع تُحرَّر من هنا، صفحةً صفحة وقسماً قسماً. الحفظ يُظهر التعديل على الموقع خلال ثوانٍ."
        actions={
          <a href="/" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 border border-line bg-paper px-3.5 text-[13.5px] font-semibold text-ink transition-colors hover:bg-sand">
            <ArrowTopRightOnSquareIcon className="size-4" />فتح الموقع
          </a>
        }
      />

      <div className="mb-6 grid grid-cols-3 gap-3">
        <Card className="!p-4">
          <p className="text-[12.5px] font-semibold text-ink-soft">حقول قابلة للتحرير</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">{allLeaves.length}</p>
        </Card>
        <Card className="!p-4">
          <p className="text-[12.5px] font-semibold text-ink-soft">نصوص معدَّلة عن الافتراضي</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">{changedFromDefault.length}</p>
        </Card>
        <Card className="!p-4">
          <p className="text-[12.5px] font-semibold text-ink-soft">تعديلات غير محفوظة الآن</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">{store.dirty ? store.modifiedLeaves.length : 0}</p>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {SITE_PAGES.map((page) => (
          <Card key={page.id} className="flex flex-col !p-5">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-[16px] font-semibold text-ink">{page.title}</h2>
              {pageChanged(page.id) > 0 && <Badge tone="warning">{pageChanged(page.id)} معدَّل</Badge>}
            </div>
            <p className="mt-1.5 flex-1 text-[13.5px] leading-6 text-ink-soft">{page.subtitle}</p>
            <p className="mt-3 text-[12.5px] text-ink-soft">
              {page.sections.length} أقسام · {pageFields(page.id)} حقلاً
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={page.href} className="inline-flex min-h-11 items-center gap-1.5 bg-[#E50046] px-4 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#C4003C]">
                <PencilSquareIcon className="size-4" />فتح المحرّر
              </Link>
              {page.liveUrl && (
                <a href={page.liveUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 border border-line px-3.5 text-[13.5px] font-semibold text-ink transition-colors hover:bg-sand">
                  <ArrowTopRightOnSquareIcon className="size-4" />معاينة
                </a>
              )}
            </div>
          </Card>
        ))}

        <Card className="flex flex-col !p-5">
          <h2 className="text-[16px] font-semibold text-ink">كيف يعمل النشر؟</h2>
          <ul className="mt-2 flex-1 list-disc space-y-1.5 ps-5 text-[13.5px] leading-6 text-ink-soft">
            <li>عدّلي أي قسم ثم «حفظ ونشر» — يظهر على الموقع خلال ثوانٍ بلا إعادة نشر تقنية.</li>
            <li>الشارة الصفراء تعني أن الحقل تغيّر عن آخر حفظ، ويمكن استعادته منفرداً.</li>
            <li>عدد العناصر في القوائم ثابت حتى لا ينكسر هيكل الصفحات.</li>
            <li>إعدادات المساعد (الشخصية والقواعد) باقية في صفحة «المساعد» وحدها.</li>
          </ul>
        </Card>
      </div>

      <Card title="النصوص المعدَّلة عن الافتراضي" subtitle="كل حقل غيّرته هنا يوماً — ابحثي واقفزي إلى صفحته للتحرير أو الاستعادة." className="mt-6">
        <div className="relative mb-4">
          <MagnifyingGlassIcon className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحثي في النصوص المعدَّلة…"
            aria-label="بحث في النصوص المعدَّلة"
            className={inputCls + " !ps-9"}
          />
        </div>
        {visibleChanged.length === 0 ? (
          <p className="py-4 text-center text-[14px] text-ink-soft">
            {changedFromDefault.length === 0 ? "كل نصوص الموقع ما زالت على الافتراضي." : "لا نتائج مطابقة للبحث."}
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {visibleChanged.slice(0, 40).map((l) => {
              const section = ALL_CMS_SECTIONS.find((s) => inSection(l.path, s.path));
              return (
                <li key={l.path} className="flex flex-wrap items-center gap-2 py-2.5 text-[13.5px]">
                  <span className="font-semibold text-ink">{fieldLabel(l.path)}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-soft" title={l.value}>{l.value}</span>
                  {section && (
                    <Link href={section.page.href} className="shrink-0 font-semibold text-[#C4003C] hover:underline">
                      {section.page.title} ← {section.title}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {visibleChanged.length > 40 && (
          <p className="mt-3 text-[12.5px] text-ink-soft">تظهر أول 40 نتيجة — ضيّقي البحث أو افتحي محرّر الصفحة المعنية.</p>
        )}
      </Card>
    </>
  );
}
