"use client";

import { useMemo, useState } from "react";
import { ArrowTopRightOnSquareIcon, ArrowUturnLeftIcon, MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { LANDING_FIELD_LABELS, getByPath } from "@/content/siteDefaults";
import { Badge, Btn, Card, ErrorState, LoadingBlock, PageHeader, inputCls } from "@/presentation/admin/primitives";
import type { CmsPageDef, CmsSectionDef } from "@/presentation/admin/cms/sections";
import type { SiteContentStore } from "@/presentation/admin/cms/useSiteContent";

/* ————— تسميات الحقول العربية ————— */
const FIELD_LABELS: Record<string, string> = {
  title: "العنوان",
  eyebrow: "العنوان الصغير",
  lead: "المقدمة",
  body: "النص",
  paragraphs: "الفقرات",
  quote: "الاقتباس",
  signature: "التوقيع",
  primary: "الزر الأساسي",
  secondary: "الزر الثانوي",
  allHref: "رابط كل الأقسام",
  allLabel: "تسمية كل الأقسام",
  href: "الرابط",
  label: "التسمية",
  cta: "نص الزر",
  q: "السؤال",
  a: "الجواب",
  note: "الملاحظة",
  imageAlt: "وصف الصورة",
  name: "الاسم",
  greeting: "الترحيب",
  disclosure: "الإفصاح",
  points: "النقاط",
  does: "ما نفعله",
  doesnt: "ما لا نفعله",
  items: "العناصر",
  facts: "الحقائق",
  steps: "الخطوات",
  pillars: "المبادئ الثابتة",
  topic: "الموضوع",
  need: "الحالة",
  progress: "التقدّم",
  recognize: "هل تجدين نفسكِ هنا؟",
  help: "خطوات الطريق",
  chips: "الاقتراحات الجاهزة",
  areas: "المناطق المخدومة",
  metaTitle: "عنوان محرك البحث (SEO)",
  metaDescription: "وصف محرك البحث (SEO)",
  group: "التصنيف",
  people: "نداء أهل الدولة",
  updatedLabel: "تسمية تاريخ التحديث",
  updatedAt: "تاريخ التحديث",
  description: "الوصف",
  sections: "الأقسام",
  icon: "الأيقونة",
  heading: "العنوان الرئيسي",
};

export function fieldLabel(path: string): string {
  const parts = path.split(".");
  const last = parts[parts.length - 1];
  if (path.startsWith("services.landings.")) {
    const rest = parts.slice(4);
    const numIdx = rest.findIndex((p) => /^\d+$/.test(p));
    const base = /^\d+$/.test(last) ? "عنصر" : (LANDING_FIELD_LABELS[last] ?? FIELD_LABELS[last] ?? last);
    if (numIdx !== -1) {
      const arrKey = rest[numIdx - 1] ?? "";
      const arrLabel = LANDING_FIELD_LABELS[arrKey] ?? FIELD_LABELS[arrKey] ?? arrKey;
      return `${arrLabel} — ${base} ${Number(rest[numIdx]) + 1}`;
    }
    return base;
  }
  if (/^\d+$/.test(last)) {
    const prev = parts[parts.length - 2] ?? "";
    return `${FIELD_LABELS[prev] ?? prev} — ${Number(last) + 1}`;
  }
  return FIELD_LABELS[last] ?? last;
}

function itemTitle(item: Record<string, unknown>, index: number): string {
  for (const key of ["title", "q", "eyebrow", "name", "label", "heading"]) {
    const v = item[key];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return `عنصر ${index + 1}`;
}

/* ————— حقل نصي واحد مع شارة «معدَّل» واستعادة فورية ————— */
function CmsField({ path, value, store, span }: { path: string; value: string; store: SiteContentStore; span?: boolean }) {
  const savedValue = getByPath(store.saved, path);
  const modified = typeof savedValue === "string" && savedValue !== value;
  const long = value.length > 110;
  return (
    <div className={`min-w-0 ${span || long ? "sm:col-span-2" : ""}`}>
      <div className="mb-1 flex min-h-8 items-center justify-between gap-2">
        <label htmlFor={`cms-${path}`} className="text-[13px] font-semibold text-ink">{fieldLabel(path)}</label>
        {modified && (
          <span className="flex items-center gap-1.5">
            <Badge tone="warning">معدَّل</Badge>
            <button
              type="button"
              onClick={() => store.resetField(path)}
              aria-label={`استعادة «${fieldLabel(path)}» لآخر قيمة محفوظة`}
              title="استعادة آخر قيمة محفوظة"
              className="grid size-8 place-items-center border border-line bg-white text-ink-soft transition-colors hover:border-ink hover:text-ink"
            >
              <ArrowUturnLeftIcon className="size-4" />
            </button>
          </span>
        )}
      </div>
      {long ? (
        <textarea
          id={`cms-${path}`}
          rows={value.length > 280 ? 4 : 3}
          value={value}
          onChange={(e) => store.setField(path, e.target.value)}
          className={inputCls + " leading-7"}
        />
      ) : (
        <input
          id={`cms-${path}`}
          value={value}
          onChange={(e) => store.setField(path, e.target.value)}
          className={inputCls}
        />
      )}
    </div>
  );
}

type RenderCtx = {
  store: SiteContentStore;
  visiblePaths: Set<string> | null;
  leafPaths: string[];
};

const hasVisible = (ctx: RenderCtx, path: string) =>
  ctx.visiblePaths === null || ctx.leafPaths.some((p) => (p === path || p.startsWith(`${path}.`)) && ctx.visiblePaths!.has(p));

/** عارض عقدي متكرر: كائن = شبكة حقول، مصفوفة نصوص = قائمة حقول، مصفوفة كائنات = بطاقات عناصر. */
function CmsNode({ node, path, ctx, depth = 0 }: { node: unknown; path: string; ctx: RenderCtx; depth?: number }) {
  const { store } = ctx;
  if (typeof node === "string") {
    if (ctx.visiblePaths && !ctx.visiblePaths.has(path)) return null;
    return <CmsField path={path} value={node} store={store} span={depth > 0} />;
  }
  if (!hasVisible(ctx, path) && path !== "") return null;

  if (Array.isArray(node)) {
    if (node.length === 0) return null;
    const allStrings = node.every((x) => typeof x === "string");
    if (allStrings) {
      return (
        <div className="min-w-0 rounded-xl border border-line bg-sand/30 p-3.5 sm:col-span-2">
          <p className="mb-2.5 text-[13px] font-semibold text-ink">
            {fieldLabel(path)} <span className="font-normal text-ink-soft">({node.length} عناصر)</span>
          </p>
          <div className="space-y-3">
            {node.map((v, i) => (
              <CmsNode key={i} node={v} path={path ? `${path}.${i}` : String(i)} ctx={ctx} depth={depth + 1} />
            ))}
          </div>
        </div>
      );
    }
    return (
      <div className="space-y-3 sm:col-span-2">
        {node.map((item, i) => (
          <div
            key={i}
            id={`cms-item-${path.replace(/\./g, "-")}-${i}`}
            className="scroll-mt-24 rounded-xl border border-line bg-white/60 p-4"
          >
            <p className="mb-3 flex items-center gap-2 text-[14px] font-semibold text-ink">
              <span className="grid size-6 shrink-0 place-items-center bg-sand text-[11px] font-bold tabular-nums text-ink-soft">{i + 1}</span>
              <span className="min-w-0 truncate">{item && typeof item === "object" ? itemTitle(item as Record<string, unknown>, i) : `عنصر ${i + 1}`}</span>
            </p>
            <CmsNode node={item} path={path ? `${path}.${i}` : String(i)} ctx={ctx} depth={depth + 1} />
          </div>
        ))}
      </div>
    );
  }

  if (node && typeof node === "object") {
    return (
      <div className={`grid gap-x-4 gap-y-3.5 ${depth > 0 ? "" : ""}`}>
        <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-2">
          {Object.entries(node as Record<string, unknown>).map(([k, v]) => (
            <CmsNode key={k} node={v} path={path ? `${path}.${k}` : k} ctx={ctx} depth={depth + 1} />
          ))}
        </div>
      </div>
    );
  }
  return null;
}

/** بطاقة قسم واحد: عنوان مرقّم، وصف، عدّاد تعديلات، واستعادة القسم كاملاً. */
export function CmsSectionCard({
  section, index, store, ctx,
}: {
  section: CmsSectionDef;
  index: number;
  store: SiteContentStore;
  ctx: RenderCtx;
}) {
  const modified = store.sectionModified(section);
  const total = store.sectionFieldCount(section);
  const node = getByPath(store.content, section.path);
  return (
    <Card
      title={section.title}
      subtitle={section.description}
      icon={<span className="text-[12px] font-bold tabular-nums">{String(index + 1).padStart(2, "0")}</span>}
      actions={
        <>
          <Badge tone={modified.length ? "warning" : "neutral"}>
            {modified.length ? `${modified.length} معدَّل` : `${total} حقل`}
          </Badge>
          {modified.length > 0 && (
            <Btn size="sm" variant="ghost" onClick={() => store.resetSection(section)}>
              <ArrowUturnLeftIcon className="size-4" />استعادة القسم
            </Btn>
          )}
        </>
      }
    >
      <CmsNode node={node} path={section.path} ctx={ctx} />
      {modified.length > 0 && (
        <p className="mt-4 border-t border-line pt-3 text-[12.5px] leading-6 text-ink-soft">
          الحقول المعدَّلة في هذا القسم: {modified.map((l) => fieldLabel(l.path)).slice(0, 8).join(" · ")}
          {modified.length > 8 ? ` · +${modified.length - 8} أخرى` : ""}
        </p>
      )}
    </Card>
  );
}

/** هيكل صفحة محرّر محتوى: ترويسة + بحث + أقسام + شريط حفظ ثابت. */
export function CmsEditorPage({
  def, store, preamble,
}: {
  def: CmsPageDef;
  store: SiteContentStore;
  preamble?: React.ReactNode;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim();
  const visiblePaths = useMemo<Set<string> | null>(() => {
    if (!q) return null;
    const out = new Set<string>();
    for (const section of def.sections) {
      // نبحث داخل قيم القسم الحالية وعناوين حقوله
      const collect = (node: unknown, path: string) => {
        if (typeof node === "string") {
          if (node.includes(q) || fieldLabel(path).includes(q) || section.title.includes(q)) out.add(path);
          return;
        }
        if (Array.isArray(node)) node.forEach((v, i) => collect(v, `${path}.${i}`));
        else if (node && typeof node === "object") Object.entries(node as Record<string, unknown>).forEach(([k, v]) => collect(v, `${path}.${k}`));
      };
      collect(getByPath(store.content, section.path), section.path);
    }
    return out;
  }, [q, def, store.content]);

  const ctx: RenderCtx = useMemo(() => {
    const leafPaths: string[] = [];
    const walk = (node: unknown, path: string) => {
      if (typeof node === "string") { leafPaths.push(path); return; }
      if (Array.isArray(node)) node.forEach((v, i) => walk(v, `${path}.${i}`));
      else if (node && typeof node === "object") Object.entries(node as Record<string, unknown>).forEach(([k, v]) => walk(v, `${path}.${k}`));
    };
    def.sections.forEach((s) => walk(getByPath(store.content, s.path), s.path));
    return { store, visiblePaths, leafPaths };
  }, [store, visiblePaths, def]);

  const visibleSections = def.sections
    .map((section, index) => ({ section, index }))
    .filter(({ section }) => !q || ctx.leafPaths.some((p) => (p === section.path || p.startsWith(`${section.path}.`)) && visiblePaths!.has(p)));

  if (store.loading && !store.ready) return <LoadingBlock label="جارٍ قراءة محتوى الموقع…" />;
  if (store.error || !store.ready) return <ErrorState message={store.error ?? "تعذّر التحميل"} onRetry={store.reload} />;

  return (
    <>
      <PageHeader
        eyebrow={def.eyebrow}
        title={def.title}
        subtitle={def.subtitle}
        actions={
          def.liveUrl ? (
            <a href={def.liveUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 border border-line bg-paper px-3.5 text-[13.5px] font-semibold text-ink transition-colors hover:bg-sand">
              <ArrowTopRightOnSquareIcon className="size-4" />معاينة مباشرة
            </a>
          ) : undefined
        }
      />

      <div className="relative mb-5">
        <MagnifyingGlassIcon className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحثي في نصوص هذه الصفحة… (كلمة، أو اسم حقل، أو عنوان قسم)"
          aria-label={`بحث في ${def.title}`}
          className={inputCls + " !ps-9"}
        />
      </div>

      {preamble}

      <div className="space-y-5">
        {visibleSections.length === 0 && <p className="py-8 text-center text-[14px] text-ink-soft">لا نصوص تطابق البحث في هذه الصفحة.</p>}
        {visibleSections.map(({ section, index }) => (
          <CmsSectionCard key={section.id} section={section} index={index} store={store} ctx={ctx} />
        ))}
      </div>

      <p className="mt-4 text-[12.5px] leading-6 text-ink-soft">
        عدد العناصر في كل قائمة ثابت (لا تُضاف أو تُحذف عناصر من هنا)، والحفظ يطبق التعديل على الموقع خلال ثوانٍ.
      </p>

      <div className="sticky -bottom-6 z-30 -mx-4 mt-6 border-t border-line bg-paper/95 px-4 pb-6 pt-3 shadow-[0_-12px_30px_-24px_rgba(33,29,25,0.45)] backdrop-blur sm:-mx-6 sm:px-6 lg:-bottom-10 lg:-mx-8 lg:px-8 lg:pb-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[14px] text-ink-soft" role="status">
            {store.dirty ? `${store.modifiedLeaves.length} تعديل غير محفوظ` : "كل تعديلات هذه الصفحة محفوظة"}
          </span>
          <div className="flex gap-2">
            {store.dirty && <Btn onClick={store.discard}>تراجع عن الكل</Btn>}
            <Btn variant="primary" loading={store.saving} disabled={!store.dirty} onClick={store.save}>حفظ ونشر على الموقع</Btn>
          </div>
        </div>
      </div>
    </>
  );
}
