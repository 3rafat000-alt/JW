"use client";

import { useMemo, useState } from "react";
import { MagnifyingGlassIcon, PencilSquareIcon, PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import type { KnowledgeCategory, KnowledgeDoc } from "@/domain/admin/types";
import { CATEGORY_LABEL, fmtDate } from "@/domain/admin/labels";
import { del, get, post, put } from "@/infrastructure/admin/AdminHttpClient";
import { useResource } from "@/application/admin/useResource";
import {
  Badge, Btn, Card, Dialog, EmptyState, ErrorState, Field, LoadingBlock, PageHeader, StaleNotice, Switch, cx, inputCls, useToast,
} from "@/presentation/admin/primitives";

type Draft = { id?: number; title: string; category: KnowledgeCategory; content: string; is_active: boolean };
const EMPTY: Draft = { title: "", category: "faq", content: "", is_active: true };
const HINT: Record<KnowledgeCategory, string> = {
  service: "ما تقدّمينه وكيف تسير الجلسة.",
  price: "الأسعار والباقات إن أردتِ أن يذكرها.",
  faq: "سؤال شائع وجوابه.",
  policy: "الخصوصية والمواعيد وما لا تقدّمينه.",
  style: "كيف تحبين أن يخاطب الزائرات.",
  script: "ردود جاهزة لمواقف محددة.",
};

export default function KnowledgePage() {
  const toast = useToast();
  const { data, error, staleError, loading, reload, setData } = useResource(() => get<KnowledgeDoc[]>("/admin/knowledge"), []);
  const [cat, setCat] = useState<"" | KnowledgeCategory>("");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState<KnowledgeDoc | null>(null);

  const all = useMemo(() => data ?? [], [data]);
  const counts = useMemo(() => {
    const m: Record<string, number> = { "": all.length };
    for (const d of all) m[d.category] = (m[d.category] ?? 0) + 1;
    return m;
  }, [all]);
  const activeCount = useMemo(() => all.filter((d) => d.is_active).length, [all]);
  const list = all.filter((d) => {
    if (cat && d.category !== cat) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return `${d.title} ${d.content}`.toLowerCase().includes(q);
  });

  async function save() {
    if (!draft) return;
    if (!draft.title.trim() || !draft.content.trim()) {
      toast("err", "العنوان والمحتوى مطلوبان");
      return;
    }
    setSaving(true);
    try {
      const { id, ...body } = draft;
      const r = id ? await put<KnowledgeDoc>(`/admin/knowledge/${id}`, body) : await post<KnowledgeDoc>("/admin/knowledge", body);
      setData(id ? (data ?? []).map((d) => (d.id === id ? r : d)) : [r, ...(data ?? [])]);
      setDraft(null);
      toast("ok", id ? "حُدّث المستند" : "أُضيف المستند");
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّر الحفظ");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(d: KnowledgeDoc) {
    setData((data ?? []).map((x) => (x.id === d.id ? { ...x, is_active: !x.is_active } : x)));
    try {
      await put(`/admin/knowledge/${d.id}`, { title: d.title, category: d.category, content: d.content, is_active: !d.is_active });
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّر التحديث");
      reload();
    }
  }

  async function remove() {
    if (!confirmDel) return;
    try {
      await del(`/admin/knowledge/${confirmDel.id}`);
      setData((data ?? []).filter((d) => d.id !== confirmDel.id));
      toast("ok", "حُذف المستند");
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّر الحذف");
    } finally {
      setConfirmDel(null);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="قاعدة معرفة أمينة"
        title="مكتبة المعرفة"
        subtitle="ما تكتبينه هنا هو كل ما يعرفه المساعد. يقسّمه النظام تلقائياً ويستشهد بالأنسب عند الرد."
        actions={
          <Btn variant="primary" onClick={() => setDraft({ ...EMPTY })}>
            <PlusIcon className="size-5" />مستند جديد
          </Btn>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {([["", "الكل"], ...Object.entries(CATEGORY_LABEL)] as [string, string][]).map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => setCat(k as "" | KnowledgeCategory)}
            aria-pressed={cat === k}
            className={cx(
              "min-h-11 rounded-full border px-4 text-[14px] font-medium transition-colors",
              cat === k ? "border-[var(--adm-accent)] bg-[var(--adm-accent)] text-white" : "border-line bg-white text-ink-soft hover:bg-sand",
            )}
          >
            {l}
            <span className={cx("ms-1.5 text-xs", cat === k ? "text-white/80" : "text-ink-soft")} dir="ltr">{counts[k] ?? 0}</span>
          </button>
        ))}
        <div className="relative ms-auto w-full sm:w-72">
          <MagnifyingGlassIcon className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-ink-soft" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث في العنوان أو المحتوى"
            aria-label="بحث في المعرفة"
            className={inputCls + " !ps-10"}
          />
        </div>
      </div>
      <p className="mb-4 text-[13px] text-ink-soft">
        الإجمالي: <b className="text-ink">{all.length}</b> مستند · المفعّلة للمساعد: <b className="text-ink">{activeCount}</b> · المعروضة الآن: <b className="text-ink">{list.length}</b>
      </p>

      <StaleNotice message={staleError} />

      {loading && !data ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <Card>
          <EmptyState
            title={cat ? "لا مستندات في هذا التصنيف" : "المعرفة فارغة"}
            text="أضيفي خدماتكِ وأسئلة تتكرر وأسلوبكِ في الكلام ليتعلّم المساعد منها."
            action={
              <Btn variant="primary" onClick={() => setDraft({ ...EMPTY })}>
                <PlusIcon className="size-5" />إضافة أول مستند
              </Btn>
            }
          />
        </Card>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {list.map((d) => (
            <li key={d.id}>
              <Card className={cx("flex h-full flex-col", !d.is_active && "opacity-70")}>
                <div className="mb-2 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold" dir="auto">{d.title}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge tone="bronze">{CATEGORY_LABEL[d.category]}</Badge>
                      <Badge>{d.chunks_count} مقطع</Badge>
                      {!d.is_active && <Badge tone="danger">معطّل</Badge>}
                    </div>
                  </div>
                  <Switch checked={d.is_active} onChange={() => toggle(d)} label={`تفعيل ${d.title}`} />
                </div>
                <p className="line-clamp-3 flex-1 whitespace-pre-wrap text-[15px] leading-7 text-ink-soft" dir="auto">{d.content}</p>
                <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-3">
                  <span className="text-[13px] text-ink-soft">آخر تحديث {fmtDate(d.updated_at)}</span>
                  <div className="flex gap-1">
                    <Btn size="sm" variant="ghost" onClick={() => setDraft({ id: d.id, title: d.title, category: d.category, content: d.content, is_active: d.is_active })}>
                      <PencilSquareIcon className="size-4" />تعديل
                    </Btn>
                    <Btn size="sm" variant="ghost" className="!text-danger" onClick={() => setConfirmDel(d)} aria-label={`حذف ${d.title}`}>
                      <TrashIcon className="size-4" />
                    </Btn>
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? "تعديل المستند" : "مستند جديد"}
        footer={
          <>
            <Btn onClick={() => setDraft(null)}>إلغاء</Btn>
            <Btn variant="primary" loading={saving} onClick={save}>حفظ</Btn>
          </>
        }
      >
        {draft && (
          <div className="space-y-4">
            <Field label="العنوان" htmlFor="kt">
              <input id="kt" autoFocus value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={inputCls} />
            </Field>
            <Field label="التصنيف" htmlFor="kc" hint={HINT[draft.category]}>
              <select id="kc" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as KnowledgeCategory })} className={inputCls}>
                {Object.entries(CATEGORY_LABEL).map(([k, l]) => (
                  <option key={k} value={k}>{l}</option>
                ))}
              </select>
            </Field>
            <Field label="المحتوى" htmlFor="kb" hint="اكتبي بأسلوب واضح وكامل؛ كل فكرة في فقرة قصيرة تُسهّل على المساعد الاستشهاد.">
              <textarea id="kb" rows={9} value={draft.content} onChange={(e) => setDraft({ ...draft, content: e.target.value })} className={inputCls} />
            </Field>
            <div className="flex items-center justify-between rounded-xl bg-sand/50 p-3">
              <span className="font-medium">مفعّل للمساعد</span>
              <Switch checked={draft.is_active} onChange={(v) => setDraft({ ...draft, is_active: v })} label="مفعّل" />
            </div>
          </div>
        )}
      </Dialog>
      <Dialog
        open={!!confirmDel}
        onClose={() => setConfirmDel(null)}
        title="حذف المستند"
        footer={
          <>
            <Btn onClick={() => setConfirmDel(null)}>إلغاء</Btn>
            <Btn variant="danger" onClick={remove}>حذف نهائياً</Btn>
          </>
        }
      >
        <p className="leading-7">سيُحذف «{confirmDel?.title}» ولن يعرفه المساعد بعد الآن.</p>
      </Dialog>
    </>
  );
}
