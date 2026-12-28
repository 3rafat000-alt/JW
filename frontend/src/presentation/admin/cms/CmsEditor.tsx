"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowTopRightOnSquareIcon, ArrowUturnLeftIcon, ChevronDownIcon, MagnifyingGlassIcon,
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

/** حقول متقدمة تُخفى افتراضياً تحت «متقدم» حتى لا تزحم المحرّر اليومي. */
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

function itemTitle(item: Record<string, unknown>, index: number): string {
  for (const key of ["title", "q", "eyebrow", "name", "label", "heading"]) {
    const v = item[key];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return `عنصر ${index + 1}`;
}

const inPath = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}.`);

/* ————— حقل نصي واحد: تسمية عربية، شارة «معدَّل»، واستعادة فورية ————— */
function CmsField({ path, value, store, span }: { path: string; value: string; store: SiteContentStore; span?: boolean }) {
  const savedValue = getByPath(store.saved, path);
  const modified = typeof savedValue === "string" && savedValue !== value;
  const long = value.length > 110;
  return (
    <div className={`min-w-0 ${span || long ? "sm:col-span-2" : ""}`}>
      <div className="mb-1.5 flex min-h-8 items-center justify-between gap-2">
        <label htmlFor={`cms-${path}`} className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
          {modified && <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-[#D97706]" />}
          {fieldLabel(path)}
        </label>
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

/** منتقي عناصر مصفوفة الكائنات: شريط اختيار أعلى، وحقول العنصر المختار فقط أسفله. */
function ItemArrayEditor({ items, path, store }: { items: unknown[]; path: string; store: SiteContentStore }) {
  const [selected, setSelected] = useState(0);
  const safeIndex = Math.min(selected, Math.max(0, items.length - 1));
  const itemModified = (index: number) =>
    store.modifiedLeaves.some((l) => inPath(l.path, `${path}.${index}`));
  const item = items[safeIndex];

  return (
    <div className="sm:col-span-2 xl:col-span-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-[13px] font-semibold text-ink">
          {fieldLabel(path)} <span className="font-normal text-ink-soft">({items.length} عناصر)</span>
        </p>
        <span className="text-[12px] tabular-nums text-ink-soft" aria-live="polite">
          العنصر {safeIndex + 1} من {items.length}
        </span>
      </div>
      <div className="mb-3 flex flex-wrap gap-1.5" role="tablist" aria-label={`اختيار ${fieldLabel(path)}`}>
        {items.map((it, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={i === safeIndex}
            onClick={() => setSelected(i)}
            className={cx(
              "inline-flex min-h-12 max-w-56 shrink-0 items-center gap-1.5 border px-3.5 text-[13px] font-medium transition-colors",
              i === safeIndex
                ? "border-[#E50046] bg-[#E50046] text-white"
                : "border-line bg-white text-ink-soft hover:border-ink hover:text-ink",
            )}
          >
            <span className="tabular-nums">{i + 1}.</span>
            <span className="truncate">
              {it && typeof it === "object" ? itemTitle(it as Record<string, unknown>, i) : `عنصر ${i + 1}`}
            </span>
            {itemModified(i) && (
              <span aria-label="فيه تعديلات غير محفوظة" className={cx("size-2 shrink-0 rounded-full", i === safeIndex ? "bg-white" : "bg-[#D97706]")} />
            )}
          </button>
        ))}
      </div>
      <div className="rounded-none border border-line bg-white/60 p-5">
        <CmsNode node={item} path={`${path}.${safeIndex}`} store={store} />
      </div>
    </div>
  );
}

/** عارض عقدي: كائن = شبكة حقول (المتقدم مطوي)، مصفوفة نصوص = صفوف مرقمة، مصفوفة كائنات = منتقي عناصر. */
function CmsNode({ node, path, store }: { node: unknown; path: string; store: SiteContentStore }) {
  if (typeof node === "string") return <CmsField path={path} value={node} store={store} />;

  if (Array.isArray(node)) {
    if (node.length === 0) return null;
    if (node.every((x) => typeof x === "string")) {
      return (
        <div className="min-w-0 sm:col-span-2 xl:col-span-3">
          <p className="mb-2 text-[13px] font-semibold text-ink">
            {fieldLabel(path)} <span className="font-normal text-ink-soft">({node.length} عناصر)</span>
          </p>
          <div className="space-y-2">
            {node.map((v, i) => {
              const p = `${path}.${i}`;
              const savedValue = getByPath(store.saved, p);
              const modified = typeof savedValue === "string" && savedValue !== v;
              return (
                <div key={i} className="flex items-start gap-2">
                  <span className={cx(
                    "mt-9 grid size-6 shrink-0 place-items-center border text-[11px] font-bold tabular-nums",
                    modified ? "border-[#D97706] bg-[#FBF3E4] text-[#92400E]" : "border-line bg-sand/60 text-ink-soft",
                  )} aria-hidden="true">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <CmsField path={p} value={v} store={store} span />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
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
        <div key={k} className="min-w-0 sm:col-span-2 xl:col-span-3">
          <p className="mb-2 text-[13px] font-semibold text-ink">{fieldLabel(childPath)}</p>
          <CmsNode node={v} path={childPath} store={store} />
        </div>
      );
    };
    return (
      <div className="min-w-0 sm:col-span-2 xl:col-span-3">
        <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
          {essential.map(renderEntry)}
        </div>
        {advanced.length > 0 && (
          <details className="group mt-3 border border-dashed border-line bg-sand/30">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-3.5 text-[13px] font-semibold text-ink-soft [&::-webkit-details-marker]:hidden">
              إعدادات متقدمة: عنوان ووصف محرك البحث
              <ChevronDownIcon className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="grid gap-x-5 gap-y-5 border-t border-line p-4 sm:grid-cols-2 xl:grid-cols-3">
              {advanced.map(renderEntry)}
            </div>
          </details>
        )}
      </div>
    );
  }
  return null;
}

/** عرض قسم واحد مختار: ترويسة (عنوان/وصف/استعادة) ثم حقوله فقط. */
function SectionView({ section, store }: { section: CmsSectionDef; store: SiteContentStore }) {
  const modified = store.sectionModified(section);
  const node = getByPath(store.content, section.path);
  return (
    <Card
      title={section.title}
      subtitle={section.description}
      pad={false}
      className="overflow-hidden"
      actions={
        modified.length ? (
          <span className="flex items-center gap-2">
            <Badge tone="warning">{modified.length} غير محفوظ</Badge>
            <Btn size="sm" variant="ghost" onClick={() => store.resetSection(section)}>
              <ArrowUturnLeftIcon className="size-4" />استعادة القسم
            </Btn>
          </span>
        ) : undefined
      }
    >
      <div className="p-5 sm:p-6">
        <CmsNode node={node} path={section.path} store={store} />
      </div>
    </Card>
  );
}

/**
 * صفحة محرّر محتوى بنمط Master–Detail:
 * قائمة أقسام ثابتة يساراً/يميناً (مع عدّاد تعديلات كل قسم)، وقسم واحد معروض في كل مرة،
 * وبحث يحوّل العرض إلى نتائج قابلة للقفز، وشريط حفظ يظهر فقط عند وجود تعديلات.
 */
export function CmsEditorPage({ def, store }: { def: CmsPageDef; store: SiteContentStore }) {
  const [activeId, setActiveId] = useState<string>(def.sections[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const q = query.trim();
  const active = def.sections.find((s) => s.id === activeId) ?? def.sections[0];

  // Ctrl/Cmd+S يحفظ من أي مكان في الصفحة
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
              <ArrowTopRightOnSquareIcon className="size-4" />معاينة مباشرة
            </a>
          ) : undefined
        }
      />

      <div className="cms-editor w-full">
      <div className="relative mb-6">
        <MagnifyingGlassIcon className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحثي في كل نصوص هذه الصفحة… (كلمة، أو اسم حقل، أو عنوان قسم)"
          aria-label={`بحث في ${def.title}`}
          className={inputCls + " min-h-[3.25rem] text-[15px] !ps-10"}
        />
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
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[17.5rem_minmax(0,1fr)]">
          <nav aria-label="أقسام هذه الصفحة" className="lg:sticky lg:top-6">
            <p className="mb-2 px-1 text-[12px] font-semibold text-ink-soft">أقسام {def.title}</p>
            <div className="border border-line bg-white p-2">
            <div className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0" role="tablist">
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
                      "flex min-h-12 shrink-0 items-center gap-2.5 border px-3.5 text-start text-[13.5px] font-medium transition-colors lg:w-full",
                      on
                        ? "border-[#E50046] border-s-[3px] border-s-[#E50046] bg-[#FFF1F4] font-semibold text-[#C4003C]"
                        : "border-transparent bg-transparent text-ink-soft hover:bg-sand hover:text-ink",
                    )}
                  >
                    <span className="text-[11px] font-bold tabular-nums opacity-60">{String(i + 1).padStart(2, "0")}</span>
                    <span className="min-w-0 flex-1 truncate">{section.title}</span>
                    <span className="text-[11.5px] tabular-nums text-ink-soft">{store.sectionFieldCount(section)}</span>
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
            <p className="mt-3 hidden px-1 text-[12px] leading-6 text-ink-soft lg:block">
              التبديل بين الأقسام لا يفقد تعديلاتكِ — تبقى محفوظة في هذه الصفحة حتى الحفظ.
            </p>
          </nav>

          {active && <SectionView key={active.id} section={active} store={store} />}
        </div>
      )}

      <p className="mt-5 text-[12.5px] leading-6 text-ink-soft">
        عدد العناصر في كل قائمة ثابت (لا تُضاف أو تُحذف عناصر من هنا)، والحفظ يطبق التعديل على الموقع خلال ثوانٍ، ويمكن الحفظ من أي مكان في الصفحة باختصار لوحة المفاتيح.
      </p>
      </div>

      {store.dirty && (
        <div className="sticky -bottom-6 z-30 -mx-4 mt-5 border-t-2 border-[#D97706] bg-[#FBF3E4] px-4 pb-6 pt-3 sm:-mx-6 sm:px-6 lg:-bottom-10 lg:-mx-8 lg:px-8 lg:pb-10" role="status">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[14px] font-medium text-[#92400E]">
              لديكِ {store.modifiedLeaves.length} {store.modifiedLeaves.length === 1 ? "تعديل غير محفوظ" : "تعديلات غير محفوظة"} — لم تظهر على الموقع بعد
            </span>
            <div className="flex gap-2">
              <Btn onClick={store.discard}>تراجع عن الكل</Btn>
              <Btn variant="primary" loading={store.saving} onClick={() => void store.save()}>حفظ ونشر على الموقع</Btn>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
