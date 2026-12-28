"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowTopRightOnSquareIcon, ArrowUturnLeftIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon,
  EyeIcon, EyeSlashIcon, MagnifyingGlassIcon,
} from "@heroicons/react/24/outline";
import { LANDING_FIELD_LABELS, getByPath, isLockedPath } from "@/content/siteDefaults";
import { Badge, Btn, Card, ErrorState, LoadingBlock, PageHeader, cx, inputCls } from "@/presentation/admin/primitives";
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
  metaTitle: "عنوان محرك البحث",
  metaDescription: "وصف محرك البحث",
  group: "التصنيف",
  people: "نداء أهل الدولة",
  updatedLabel: "تسمية تاريخ التحديث",
  updatedAt: "تاريخ التحديث",
  description: "الوصف",
  sections: "الأقسام",
  icon: "الأيقونة",
  heading: "العنوان الرئيسي",
  landings: "أبواب الخدمات",
  groups: "التصنيفات",
  doors: "الأبواب",
};

/** شرح قصير يظهر تحت اسم الحقل: ماذا يغيّر وأين يظهر. */
const FIELD_HELP: Record<string, string> = {
  eyebrow: "سطر صغير فوق العنوان.",
  title: "العنوان الرئيسي الذي تقرأه الزائرة أولاً.",
  heading: "عنوان القسم داخل الصفحة.",
  lead: "فقرة قصيرة تحت العنوان توضّح الفكرة.",
  body: "النص الكامل الذي يظهر في الصفحة.",
  description: "وصف مختصر يظهر مع عنوان القسم.",
  quote: "اقتباس بصياغة مختلفة، غالباً بخط أكبر.",
  signature: "اسم موقّع أسفل الاقتباس.",
  primary: "نص الزر الأساسي (مثل: اكتبي لي على واتساب).",
  secondary: "نص الزر الثانوي بجانب الأساسي.",
  label: "التسمية التي تظهر على الزر أو الرابط.",
  cta: "نص الزر داخل هذا القسم.",
  href: "وجهة الرابط عند الضغط.",
  allLabel: "نص رابط «كل الأقسام».",
  allHref: "وجهة رابط «كل الأقسام».",
  q: "السؤال كما تقرأه الزائرة.",
  a: "الجواب الكامل أسفل السؤال.",
  note: "ملاحظة صغيرة تظهر مع النص.",
  imageAlt: "وصف الصورة لقارئات الشاشة ومحركات البحث.",
  metaTitle: "العنوان في نتائج البحث والمشاركة.",
  metaDescription: "الوصف في نتائج البحث والمشاركة.",
  name: "الاسم الظاهر في هذا الموضع.",
  greeting: "أول سطر ترحيب في المحادثة.",
  disclosure: "الإفصاح الذي يظهر مع رد المساعدة.",
  areas: "المناطق التي تُذكر في صفحة الدولة.",
  updatedAt: "تاريخ آخر تحديث محتوى الصفحة.",
};

/** حقول تُحرَّر دائماً كمربعات نصية بعرض كامل (بترتيب ثابت لا يتغير بطول القيمة). */
const TEXTAREA_KEYS = new Set([
  "lead", "body", "description", "metaDescription", "quote", "note", "a", "disclosure",
  "greeting", "persona", "signature", "areas", "privacyNote", "countryNote",
]);

/** حقول متقدمة تُخفى افتراضياً تحت «متقدم». */
const ADVANCED_KEYS = new Set(["metaTitle", "metaDescription"]);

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

function lastKey(path: string): string {
  const parts = path.split(".");
  const last = parts[parts.length - 1];
  return /^\d+$/.test(last) ? (parts[parts.length - 2] ?? last) : last;
}

function isTextarea(path: string, value: string): boolean {
  return TEXTAREA_KEYS.has(lastKey(path)) || value.length > 220;
}

function itemTitle(item: Record<string, unknown>, index: number): string {
  for (const key of ["title", "q", "eyebrow", "name", "label", "heading"]) {
    const v = item[key];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return `عنصر ${index + 1}`;
}

const inPath = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}.`);

/* ————— حقل مفرد ————— */
function CmsField({ path, value, store }: { path: string; value: string; store: SiteContentStore }) {
  const savedValue = getByPath(store.saved, path);
  const modified = typeof savedValue === "string" && savedValue !== value;
  const textarea = isTextarea(path, value);
  const help = FIELD_HELP[lastKey(path)];
  return (
    <div className={textarea ? "min-w-0 sm:col-span-2" : "min-w-0"}>
      <div className="mb-1.5 flex min-h-7 items-center justify-between gap-2">
        <label htmlFor={`cms-${path}`} className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
          {modified && <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-[#D97706]" />}
          {fieldLabel(path)}
        </label>
        {modified && (
          <button
            type="button"
            onClick={() => store.resetField(path)}
            aria-label={`استعادة «${fieldLabel(path)}» لآخر قيمة محفوظة`}
            title="استعادة آخر قيمة محفوظة"
            className="grid size-7 place-items-center text-ink-soft transition-colors hover:text-ink"
          >
            <ArrowUturnLeftIcon className="size-4" />
          </button>
        )}
      </div>
      {textarea ? (
        <textarea
          id={`cms-${path}`}
          rows={value.length > 280 ? 4 : 3}
          value={value}
          onChange={(e) => store.setField(path, e.target.value)}
          aria-describedby={help ? `cms-help-${path}` : undefined}
          className={inputCls + " leading-7"}
        />
      ) : (
        <input
          id={`cms-${path}`}
          value={value}
          onChange={(e) => store.setField(path, e.target.value)}
          aria-describedby={help ? `cms-help-${path}` : undefined}
          className={inputCls}
        />
      )}
      {help && <p id={`cms-help-${path}`} className="mt-1.5 text-[12px] leading-5 text-ink-soft">{help}</p>}
    </div>
  );
}

/** قائمة نصوص: صفوف مرقّمة محاذية تحت عنوان واحد. */
function StringArrayEditor({ items, path, store }: { items: string[]; path: string; store: SiteContentStore }) {
  const textarea = TEXTAREA_KEYS.has(lastKey(path)) || items.some((v) => v.length > 220);
  return (
    <div className="min-w-0 sm:col-span-2">
      <p className="mb-2.5 text-[13px] font-semibold text-ink">
        {fieldLabel(path)} <span className="font-normal text-ink-soft">({items.length} عناصر)</span>
      </p>
      <div className="space-y-2">
        {items.map((v, i) => {
          const p = `${path}.${i}`;
          const savedValue = getByPath(store.saved, p);
          const modified = typeof savedValue === "string" && savedValue !== v;
          return (
            <div key={i} className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className={cx(
                  "mt-2 w-5 shrink-0 text-center text-[11.5px] font-semibold tabular-nums",
                  modified ? "text-[#B45309]" : "text-ink-soft",
                )}
              >
                {i + 1}
              </span>
              {textarea ? (
                <textarea
                  id={`cms-${p}`}
                  aria-label={`${fieldLabel(path)} — عنصر ${i + 1}`}
                  rows={v.length > 200 ? 3 : 2}
                  value={v}
                  onChange={(e) => store.setField(p, e.target.value)}
                  className={inputCls + " min-w-0 flex-1 leading-7"}
                />
              ) : (
                <input
                  id={`cms-${p}`}
                  aria-label={`${fieldLabel(path)} — عنصر ${i + 1}`}
                  value={v}
                  onChange={(e) => store.setField(p, e.target.value)}
                  className={inputCls + " min-w-0 flex-1"}
                />
              )}
              {modified && (
                <button
                  type="button"
                  onClick={() => store.resetField(p)}
                  aria-label={`استعادة عنصر ${i + 1} لآخر قيمة محفوظة`}
                  title="استعادة آخر قيمة محفوظة"
                  className="mt-2 grid size-7 shrink-0 place-items-center text-ink-soft transition-colors hover:text-ink"
                >
                  <ArrowUturnLeftIcon className="size-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** منتقي عناصر مصفوفة الكائنات: قائمة جانبية + حقول العنصر المختار. */
function ItemArrayEditor({ items, path, store }: { items: unknown[]; path: string; store: SiteContentStore }) {
  const [selected, setSelected] = useState(0);
  const safeIndex = Math.min(selected, Math.max(0, items.length - 1));
  const itemModified = (index: number) => store.modifiedLeaves.some((l) => inPath(l.path, `${path}.${index}`));
  const item = items[safeIndex];

  return (
    <div className="min-w-0 sm:col-span-2">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] font-semibold text-ink">
          {fieldLabel(path)} <span className="font-normal text-ink-soft">({items.length} عناصر)</span>
        </p>
        <div className="flex items-center gap-1">
          <span className="min-w-20 text-center text-[12px] tabular-nums text-ink-soft" aria-live="polite">{safeIndex + 1} من {items.length}</span>
          <button type="button" disabled={safeIndex === 0} onClick={() => setSelected(safeIndex - 1)} aria-label="العنصر السابق" className="grid size-8 place-items-center text-ink transition-colors hover:text-[#C4003C] disabled:opacity-30">
            <ChevronRightIcon className="size-4" />
          </button>
          <button type="button" disabled={safeIndex >= items.length - 1} onClick={() => setSelected(safeIndex + 1)} aria-label="العنصر التالي" className="grid size-8 place-items-center text-ink transition-colors hover:text-[#C4003C] disabled:opacity-30">
            <ChevronLeftIcon className="size-4" />
          </button>
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <div
          className="flex gap-1 overflow-x-auto border border-line bg-white p-1 lg:max-h-[36rem] lg:flex-col lg:overflow-y-auto"
          role="tablist"
          aria-label={`اختيار ${fieldLabel(path)}`}
        >
          {items.map((it, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === safeIndex}
              onClick={() => setSelected(i)}
              className={cx(
                "flex min-h-10 w-full shrink-0 items-center gap-2 border-s-2 px-2.5 py-1.5 text-start text-[12.5px] transition-colors lg:max-w-none",
                i === safeIndex
                  ? "border-s-[#E50046] bg-[#FFF1F4] font-semibold text-[#C4003C]"
                  : "border-s-transparent text-ink-soft hover:bg-sand hover:text-ink",
              )}
            >
              <span className="w-4 shrink-0 text-center text-[11px] font-semibold tabular-nums opacity-70">{i + 1}</span>
              <span className="min-w-0 flex-1 leading-5 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] overflow-hidden">
                {it && typeof it === "object" ? itemTitle(it as Record<string, unknown>, i) : `عنصر ${i + 1}`}
              </span>
              {itemModified(i) && <span aria-label="فيه تعديلات غير محفوظة" className="size-1.5 shrink-0 rounded-full bg-[#D97706]" />}
            </button>
          ))}
        </div>

        <div className="min-w-0 border border-line bg-white/60 p-4 sm:p-5">
          <CmsNode node={item} path={`${path}.${safeIndex}`} store={store} />
        </div>
      </div>
    </div>
  );
}

/** معاينة نصية تقريبية للقسم قبل الحفظ. */
const PREVIEW_MAX = 24;

function SectionPreview({ node, path }: { node: unknown; path: string }) {
  const lines: React.ReactNode[] = [];
  const walk = (n: unknown, p: string, depth: number) => {
    if (lines.length >= PREVIEW_MAX) return;
    if (typeof n === "string") {
      const v = n.trim();
      if (!v) return;
      const k = lastKey(p);
      if (k === "eyebrow") lines.push(<p key={p} className="text-[12px] font-semibold tracking-wide text-[#C4003C]">{v}</p>);
      else if (k === "title" || k === "heading") lines.push(<h4 key={p} className={depth ? "pt-1 text-[15.5px] font-semibold leading-7" : "text-[23px] font-semibold leading-snug"}>{v}</h4>);
      else if (["lead", "body", "description", "quote", "note", "a", "disclosure", "greeting"].includes(k))
        lines.push(<p key={p} className="text-[13.5px] leading-7 text-ink-soft">{v}</p>);
      else if (["primary", "secondary", "label", "cta", "allLabel"].includes(k))
        lines.push(<span key={p} className="inline-flex min-h-8 items-center border border-[#E50046] px-2.5 text-[12px] font-semibold text-[#C4003C]">{v}</span>);
      else lines.push(<p key={p} className="text-[12.5px] leading-6"><span className="font-semibold text-ink">{fieldLabel(p)}: </span><span className="text-ink-soft">{v}</span></p>);
      return;
    }
    if (Array.isArray(n)) { n.forEach((x, i) => walk(x, `${p}.${i}`, depth + 1)); return; }
    if (n && typeof n === "object") Object.entries(n as Record<string, unknown>).forEach(([k, v]) => walk(v, `${p}.${k}`, depth));
  };
  walk(node, path, 0);

  return (
    <div className="mt-5 border border-line bg-white p-5" dir="rtl" style={{ fontFamily: "var(--font-cairo), Cairo, 'IBM Plex Sans Arabic', sans-serif" }}>
      <p className="mb-3 text-[11.5px] font-semibold text-ink-soft">معاينة تقريبية للنصوص كما هي الآن — قبل الحفظ</p>
      {lines.length === 0 ? (
        <p className="text-[13px] text-ink-soft">لا نصوص لعرضها في هذا القسم.</p>
      ) : (
        <div className="space-y-2.5">{lines}</div>
      )}
      <p className="mt-4 border-t border-line pt-2 text-[11.5px] leading-5 text-ink-soft">
        هذه معاينة نصية فقط؛ الشكل النهائي يظهر على الموقع بعد الحفظ.
      </p>
    </div>
  );
}

/** عارض عقدي منظم: شبكة حقلين ثابتة، النصوص الطويلة بعرض كامل، القوائم كتل مستقلة. */
function CmsNode({ node, path, store }: { node: unknown; path: string; store: SiteContentStore }) {
  if (typeof node === "string") return <CmsField path={path} value={node} store={store} />;

  if (Array.isArray(node)) {
    if (node.length === 0) return null;
    if (node.every((x) => typeof x === "string")) {
      return <StringArrayEditor items={node as string[]} path={path} store={store} />;
    }
    return <ItemArrayEditor items={node} path={path} store={store} />;
  }

  if (node && typeof node === "object") {
    const entries = Object.entries(node as Record<string, unknown>).filter(
      ([k, v]) => !(typeof v === "string" && isLockedPath(path ? `${path}.${k}` : k)),
    );
    const essential = entries.filter(([k]) => !ADVANCED_KEYS.has(k));
    const advanced = entries.filter(([k]) => ADVANCED_KEYS.has(k));
    const renderEntry = ([k, v]: [string, unknown]) => {
      const childPath = path ? `${path}.${k}` : k;
      if (typeof v === "string") return <CmsField key={k} path={childPath} value={v} store={store} />;
      return (
        <div key={k} className="min-w-0 sm:col-span-2">
          <p className="mb-2.5 text-[13px] font-semibold text-ink">{fieldLabel(childPath)}</p>
          <CmsNode node={v} path={childPath} store={store} />
        </div>
      );
    };
    return (
      <div className="min-w-0 sm:col-span-2">
        <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          {essential.map(renderEntry)}
        </div>
        {advanced.length > 0 && (
          <details className="group mt-5 border border-dashed border-line bg-sand/30">
            <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between px-4 text-[12.5px] font-semibold text-ink-soft [&::-webkit-details-marker]:hidden">
              إعدادات متقدمة: عنوان ووصف محرك البحث
              <ChevronDownIcon className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="grid gap-x-6 gap-y-5 border-t border-line p-4 sm:grid-cols-2">
              {advanced.map(renderEntry)}
            </div>
          </details>
        )}
      </div>
    );
  }
  return null;
}

/** عرض قسم واحد مع معاينة اختيارية. */
function SectionView({ section, store, index }: { section: CmsSectionDef; store: SiteContentStore; index: number }) {
  const [preview, setPreview] = useState(false);
  const modified = store.sectionModified(section);
  const node = getByPath(store.content, section.path);
  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <span className="text-[12px] font-semibold tabular-nums text-ink-soft">{index + 1}.</span>
          {section.title}
        </span>
      }
      subtitle={section.description}
      pad={false}
      className="overflow-hidden"
      actions={
        <span className="flex flex-wrap items-center gap-2">
          {modified.length > 0 && <Badge tone="warning">{modified.length} غير محفوظ</Badge>}
          <Btn size="sm" variant="ghost" onClick={() => setPreview((p) => !p)} aria-pressed={preview}>
            {preview ? <EyeSlashIcon className="size-4" /> : <EyeIcon className="size-4" />}
            {preview ? "إخفاء المعاينة" : "معاينة"}
          </Btn>
          {modified.length > 0 && (
            <Btn size="sm" variant="ghost" onClick={() => store.resetSection(section)}>
              <ArrowUturnLeftIcon className="size-4" />استعادة
            </Btn>
          )}
        </span>
      }
    >
      <div className="p-4 sm:p-5">
        <CmsNode node={node} path={section.path} store={store} />
        {preview && <SectionPreview node={node} path={section.path} />}
      </div>
    </Card>
  );
}

/**
 * محرّر المحتوى: قائمة أقسام هادئة، قسم واحد بشبكة حقلين، معاينة قبل الحفظ،
 * ووضع «عرض الكل» لمن يفضّل التحرير المتسلسل بلا تبديل.
 */
export function CmsEditorPage({ def, store }: { def: CmsPageDef; store: SiteContentStore }) {
  const [activeId, setActiveId] = useState<string>(def.sections[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [viewAll, setViewAll] = useState(false);
  const q = query.trim();
  const active = def.sections.find((s) => s.id === activeId) ?? def.sections[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (store.dirty && !store.saving) void store.save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [store]);

  const searchResults = useMemo(() => {
    if (!q) return [];
    const out: { section: CmsSectionDef; path: string; value: string }[] = [];
    for (const section of def.sections) {
      const walk = (node: unknown, path: string) => {
        if (typeof node === "string") {
          if (node.includes(q) || fieldLabel(path).includes(q) || section.title.includes(q)) out.push({ section, path, value: node });
          return;
        }
        if (Array.isArray(node)) node.forEach((v, i) => walk(v, `${path}.${i}`));
        else if (node && typeof node === "object") Object.entries(node as Record<string, unknown>).forEach(([k, v]) => walk(v, `${path}.${k}`));
      };
      walk(getByPath(store.content, section.path), section.path);
    }
    return out;
  }, [q, def, store.content]);

  function jumpTo(section: CmsSectionDef, path: string) {
    setActiveId(section.id);
    setViewAll(false);
    setQuery("");
    window.setTimeout(() => {
      const el = document.getElementById(`cms-${path}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) el.focus({ preventScroll: true });
    }, 60);
  }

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
              <ArrowTopRightOnSquareIcon className="size-4" />فتح الموقع
            </a>
          ) : undefined
        }
      />

      <div className="cms-editor w-full">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <MagnifyingGlassIcon className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحثي في نصوص هذه الصفحة… (كلمة، اسم حقل، أو عنوان قسم)"
              aria-label={`بحث في ${def.title}`}
              className={inputCls + " min-h-11 text-[14px] !ps-10"}
            />
          </div>
          {!q && (
            <div className="flex shrink-0 border border-line bg-white p-1" role="group" aria-label="طريقة العرض">
              <button
                type="button"
                onClick={() => setViewAll(false)}
                aria-pressed={!viewAll}
                className={cx("min-h-9 px-3 text-[12.5px] font-semibold transition-colors", !viewAll ? "bg-[#FFF1F4] text-[#C4003C]" : "text-ink-soft hover:text-ink")}
              >
                قسم واحد
              </button>
              <button
                type="button"
                onClick={() => setViewAll(true)}
                aria-pressed={viewAll}
                className={cx("min-h-9 px-3 text-[12.5px] font-semibold transition-colors", viewAll ? "bg-[#FFF1F4] text-[#C4003C]" : "text-ink-soft hover:text-ink")}
              >
                عرض الكل
              </button>
            </div>
          )}
        </div>

        {q ? (
          <Card title={`نتائج البحث عن «${q}»`} subtitle={`${searchResults.length} نتيجة — اضغطي أي نتيجة للقفز إلى حقلها.`}>
            {searchResults.length === 0 ? (
              <p className="py-6 text-center text-[14px] text-ink-soft">لا نصوص تطابق البحث.</p>
            ) : (
              <ul className="divide-y divide-line">
                {searchResults.slice(0, 60).map((r) => (
                  <li key={r.path}>
                    <button type="button" onClick={() => jumpTo(r.section, r.path)} className="flex min-h-11 w-full flex-wrap items-center gap-2 py-2 text-start text-[13.5px] transition-colors hover:bg-sand/50">
                      <span className="font-semibold text-ink">{fieldLabel(r.path)}</span>
                      <span className="min-w-0 flex-1 truncate text-ink-soft" title={r.value}>{r.value}</span>
                      <span className="shrink-0 text-[12px] font-medium text-[#C4003C]">{r.section.title} ←</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {searchResults.length > 60 && <p className="mt-3 text-[12.5px] text-ink-soft">تظهر أول 60 نتيجة — ضيّقي كلمة البحث.</p>}
          </Card>
        ) : viewAll ? (
          <div className="space-y-5">
            {def.sections.map((section, i) => (
              <div key={section.id} id={`cms-sec-${section.id}`}>
                <SectionView section={section} store={store} index={i} />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid items-start gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
            <nav aria-label="أقسام هذه الصفحة" className="lg:sticky lg:top-6">
              <div className="border border-line bg-white p-1.5">
                <div className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0" role="tablist">
                  {def.sections.map((section, i) => {
                    const count = store.sectionModified(section).length;
                    const on = section.id === active?.id;
                    return (
                      <button
                        key={section.id}
                        type="button"
                        role="tab"
                        aria-selected={on}
                        onClick={() => setActiveId(section.id)}
                        className={cx(
                          "flex min-h-10 shrink-0 items-center gap-2 border-s-2 px-2.5 py-1.5 text-start text-[13px] transition-colors lg:w-full",
                          on
                            ? "border-s-[#E50046] bg-[#FFF1F4] font-semibold text-[#C4003C]"
                            : "border-s-transparent text-ink-soft hover:bg-sand hover:text-ink",
                        )}
                      >
                        <span className={cx("w-4 shrink-0 text-center text-[11px] font-semibold tabular-nums", on ? "text-[#C4003C]" : "opacity-60")}>{i + 1}</span>
                        <span className="min-w-0 flex-1 truncate">{section.title}</span>
                        {count > 0 && (
                          <span className="grid min-h-5 min-w-5 place-items-center rounded-full bg-[#D97706] px-1 text-[11px] font-bold tabular-nums text-white" aria-label={`${count} تعديلات غير محفوظة`}>
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="mt-2.5 px-1 text-[11.5px] leading-5 text-ink-soft">
                التبديل بين الأقسام لا يفقد تعديلاتكِ.
              </p>
            </nav>

            {active && <SectionView key={active.id} section={active} store={store} index={def.sections.indexOf(active)} />}
          </div>
        )}
      </div>

      {store.dirty && (
        <div className="sticky -bottom-6 z-30 -mx-4 mt-4 border-t-2 border-[#D97706] bg-[#FBF3E4] px-4 pb-6 pt-2.5 sm:-mx-6 sm:px-6 lg:-bottom-10 lg:-mx-8 lg:px-8 lg:pb-10" role="status">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[13.5px] font-medium text-[#92400E]">
              {store.modifiedLeaves.length} {store.modifiedLeaves.length === 1 ? "تعديل غير محفوظ" : "تعديلات غير محفوظة"} — لم تظهر على الموقع بعد
              <span className="ms-2 hidden text-[11.5px] font-normal opacity-70 sm:inline">(Ctrl+S للحفظ)</span>
            </span>
            <div className="flex gap-2">
              <Btn size="sm" onClick={store.discard}>تراجع عن الكل</Btn>
              <Btn size="sm" variant="primary" loading={store.saving} onClick={() => void store.save()}>حفظ ونشر على الموقع</Btn>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
