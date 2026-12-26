"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpenIcon, PaperAirplaneIcon, PlusIcon, ShieldCheckIcon, TrashIcon } from "@heroicons/react/24/outline";
import type { AssistantSettings } from "@/domain/admin/types";
import { get, post, put } from "@/infrastructure/admin/AdminHttpClient";
import { useResource } from "@/application/admin/useResource";
import {
  Btn, Card, ErrorState, Field, LoadingBlock, PageHeader, Switch, cx, inputCls, useToast,
} from "@/presentation/admin/primitives";

const SAFETY = [
  "الصدق عند السؤال المباشر عن طبيعتها: تُجب أنها مساعدة آلية، ولا تدّعي أبداً أنها بشر أو الشيخة.",
  "عدم الوعد بأي نتيجة أو ضمان مهما كانت الصياغة.",
  "عدم الضغط على الزائرة أو استغلال ضعفها أو استعجالها.",
  "عند ظهور أزمة أو أذى للنفس تتوقف عن البيع وتخبرها بالاتصال بالجهات المختصة فوراً.",
];

export default function AssistantPage() {
  const toast = useToast();
  const { data, error, loading, reload, setData } = useResource(() => get<AssistantSettings>("/admin/assistant"), []);
  const [edits, setForm] = useState<AssistantSettings | null>(null);
  const form = edits ?? data;
  const [saving, setSaving] = useState(false);

  if (loading && !data) return <LoadingBlock />;
  if (error || !form) return <ErrorState message={error ?? "تعذّر التحميل"} onRetry={reload} />;

  const set = <K extends keyof AssistantSettings>(k: K, v: AssistantSettings[K]) => setForm({ ...form, [k]: v });
  const dirty = edits !== null && JSON.stringify(edits) !== JSON.stringify(data);

  async function save() {
    if (!form) return;
    setSaving(true);
    try {
      const r = await put<AssistantSettings>("/admin/assistant", form);
      setData(r);
      setForm(null);
      toast("ok", "حُفظت إعدادات المساعد");
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّر الحفظ");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader title="صوت نهلى وإعداداته" subtitle="أنتِ من يحدد كيف يتكلم وماذا يعرف. كل ما تكتبينه هنا يُطبَّق مباشرة بعد الحفظ." />

      <div className="mb-6 flex gap-3 rounded-2xl border border-calm/25 bg-calm-wash p-4 text-calm-deep">
        <ShieldCheckIcon className="mt-0.5 size-6 shrink-0" />
        <div className="text-[15px]">
          <p className="font-semibold">قواعد أمان ثابتة من الخادم، لا تُلغى من هذه الصفحة</p>
          <ul className="mt-1.5 list-disc space-y-0.5 ps-5 text-[14px] leading-6">
            {SAFETY.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <div className="space-y-5">
          <Card>
            <h2 className="mb-4 font-semibold">الهوية والترحيب</h2>
            <div className="space-y-4">
              <Field label="اسم المساعد" htmlFor="nm">
                <input id="nm" value={form.name} onChange={(e) => set("name", e.target.value)} className={inputCls} />
              </Field>
              <Field label="رسالة الترحيب" htmlFor="gr" hint="أول ما تقرؤه الزائرة عند فتح المحادثة.">
                <textarea id="gr" rows={2} value={form.greeting} onChange={(e) => set("greeting", e.target.value)} className={inputCls} />
              </Field>
              <Field label="جواب طبيعتها عند السؤال" htmlFor="ds" hint="يُستعمل حين تسأل الزائرة صراحةً عن طبيعتها، ويُجاب بالصدق؛ لا يُعرض كشريط ثابت في المحادثة.">
                <textarea id="ds" rows={2} value={form.disclosure} onChange={(e) => set("disclosure", e.target.value)} className={inputCls} />
              </Field>
            </div>
          </Card>

          <Card>
            <h2 className="mb-4 font-semibold">الشخصية والنبرة</h2>
            <div className="space-y-4">
              <Field label="من هو وما دوره؟" htmlFor="pp" hint="اشرحي له دوره كما تشرحين لسكرتيرة جديدة.">
                <textarea id="pp" rows={5} value={form.persona_prompt} onChange={(e) => set("persona_prompt", e.target.value)} className={inputCls} />
              </Field>
              <Field label="طريقة الكلام (النبرة)" htmlFor="tn">
                <textarea id="tn" rows={2} value={form.tone} onChange={(e) => set("tone", e.target.value)} className={inputCls} />
              </Field>
            </div>
          </Card>

          <Card>
            <h2 className="mb-1 font-semibold">قواعد إضافية</h2>
            <p className="mb-4 text-[14px] leading-6 text-ink-soft">
              كل قاعدة جملة واضحة يلتزم بها المساعد في كل محادثة. ابدئي القاعدة بـ <span dir="ltr">[واتساب]</span> لتخصّها بمحادثات واتساب وحدها، أو بـ <span dir="ltr">[موقع]</span> لتخصّها بالموقع، أو بـ <span dir="ltr">[صفحة:فك السحر والعين]</span> لتخصّها بصفحة/موضوع معيّن وحدها (كل صفحة وكيلها الخاص).
            </p>
            <ul className="space-y-2">
              {form.rules.map((r, i) => (
                <li key={i} className="flex gap-2">
                  <input value={r} aria-label={`قاعدة ${i + 1}`} onChange={(e) => set("rules", form.rules.map((x, j) => (j === i ? e.target.value : x)))} className={inputCls} />
                  <button type="button" onClick={() => set("rules", form.rules.filter((_, j) => j !== i))} aria-label="حذف القاعدة" className="grid size-11 shrink-0 place-items-center rounded-xl border border-line text-danger hover:bg-[#f6e6e2]">
                    <TrashIcon className="size-5" />
                  </button>
                </li>
              ))}
            </ul>
            <Btn size="sm" className="mt-3" onClick={() => set("rules", [...form.rules, ""])}>
              <PlusIcon className="size-4" />إضافة قاعدة
            </Btn>
            <div className="mt-5">
              <Field label="مواضيع يتجنّبها" htmlFor="fb" hint="يحوّل الحديث فيها إليكِ بدل أن يجيب.">
                <textarea id="fb" rows={2} value={form.forbidden_topics} onChange={(e) => set("forbidden_topics", e.target.value)} className={inputCls} />
              </Field>
            </div>
          </Card>

          <Card>
            <h2 className="mb-2 font-semibold">السلوك والتحويل لواتساب</h2>
            <p className="mb-4 text-[14px] leading-6 text-ink-soft">
              واتساب يجمع الاسم والمشكلة والمدينة والوقت المناسب، سؤالاً في كل مرة. العبارات المتعلّمة من كلامكِ في المحادثات القديمة تُحفظ بوسم <span dir="ltr">[واتساب]</span> وتظهر في القواعد أعلاه.
            </p>
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4 rounded-xl bg-sand/50 p-3.5">
                <div>
                  <p className="font-medium">الرد التلقائي</p>
                  <p className="text-[14px] leading-6 text-ink-soft">عند الإيقاف لا يرد المساعد وتصلكِ المحادثات لتردي بنفسكِ.</p>
                </div>
                <Switch checked={form.auto_reply_enabled} onChange={(v) => set("auto_reply_enabled", v)} label="الرد التلقائي" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="النموذج (SubQ)" htmlFor="md" hint="مثل subq-savant-latest — أي نموذج متاح لمفتاح SubQ. التغيير يُطبَّق فوراً بعد الحفظ.">
                  <input id="md" dir="ltr" list="subq-models" value={form.model} onChange={(e) => set("model", e.target.value)} className={inputCls + " text-left"} />
                  <datalist id="subq-models">
                    <option value="subq-savant-latest" />
                    <option value="subq-savant-1.5" />
                    <option value="subq-savant-1.4" />
                    <option value="subq-snap-latest" />
                  </datalist>
                </Field>
                <Field label={`الحرارة: ${form.temperature.toFixed(1)}`} htmlFor="tp" hint="SubQ Savant يثبّت الحرارة على 1 تلقائياً؛ يُحفظ الرقم للتوافق فقط.">
                  <input id="tp" type="range" min={0} max={1.5} step={0.1} value={form.temperature} onChange={(e) => set("temperature", Number(e.target.value))} className="h-11 w-full accent-[#2f5d50]" />
                </Field>
                <Field label="أقصى طول للرد (حرف)" htmlFor="mx" hint="من 150 إلى 1500 حرف.">
                  <input id="mx" type="number" min={150} max={1500} dir="ltr" value={form.max_reply_chars} onChange={(e) => set("max_reply_chars", Number(e.target.value))} className={inputCls + " text-left"} />
                </Field>
                <Field label="اقتراح واتساب بعد (رسائل)" htmlFor="hf" hint="عدد رسائل الزائرة قبل أن يقترح التحدث معكِ.">
                  <input id="hf" type="number" min={1} max={30} dir="ltr" value={form.handoff_after_messages} onChange={(e) => set("handoff_after_messages", Number(e.target.value))} className={inputCls + " text-left"} />
                </Field>
                <div className="rounded-xl border border-line bg-sand/50 px-3.5 py-3 text-[13.5px] leading-6 text-ink-soft">
                  <b className="text-ink">رقم واتساب الأزرار:</b> يُضبط تلقائياً من رقم الجسر المرتبط عند ربط واتساب — لا حاجة لإدخاله يدوياً. لإدارة الربط افتحي صفحة «ربط واتساب».
                </div>
              </div>
              <Field label="رسالة واتساب الجاهزة" htmlFor="wp" hint="استخدمي {ref_code} ليُدرَج الرقم المرجعي ويربط المحادثة بالإعلان.">
                <textarea id="wp" rows={2} value={form.whatsapp_prefill} onChange={(e) => set("whatsapp_prefill", e.target.value)} className={inputCls} />
              </Field>
            </div>
          </Card>
        </div>

        <Playground />
      </div>

      <div className="sticky -bottom-6 z-30 -mx-4 mt-6 border-t border-line bg-paper/95 px-4 pb-6 pt-3 shadow-[0_-12px_30px_-24px_rgba(33,29,25,0.45)] backdrop-blur sm:-mx-6 sm:px-6 lg:-bottom-10 lg:-mx-8 lg:px-8 lg:pb-10">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[14px] text-ink-soft">{dirty ? "لديكِ تعديلات غير محفوظة" : "كل شيء محفوظ"}</span>
          <div className="flex gap-2">
            {dirty && <Btn onClick={() => setForm(null)}>تراجع</Btn>}
            <Btn variant="primary" loading={saving} disabled={!dirty} onClick={save}>حفظ الإعدادات</Btn>
          </div>
        </div>
      </div>
    </>
  );
}

type Turn = { role: "user" | "assistant"; content: string };

function Playground() {
  const toast = useToast();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [sources, setSources] = useState<{ id: number; title: string; score: number }[]>([]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [turns, busy]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t || busy) return;
    const next = [...turns, { role: "user" as const, content: t }];
    setTurns(next);
    setText("");
    setBusy(true);
    try {
      const r = await post<{ reply: string; sources: typeof sources }>("/admin/assistant/test", { messages: next });
      setTurns([...next, { role: "assistant", content: r.reply }]);
      setSources(r.sources ?? []);
    } catch (x) {
      toast("err", x instanceof Error ? x.message : "تعذّرت التجربة");
      setTurns(turns);
      setText(t);
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="xl:sticky xl:top-6 xl:self-start">
      <Card pad={false} className="flex h-[26rem] flex-col overflow-hidden">
        <header className="flex items-center justify-between border-b border-line px-4 py-3">
          <div>
            <h2 className="font-semibold">ملعب التجربة</h2>
            <p className="text-[13px] text-ink-soft">جرّبي المساعد بالإعدادات المحفوظة، بلا أثر على المحادثات.</p>
          </div>
          {turns.length > 0 && (
            <Btn size="sm" variant="ghost" onClick={() => { setTurns([]); setSources([]); }}>مسح</Btn>
          )}
        </header>
        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto bg-sand/30 p-3.5">
          {turns.length === 0 && <p className="py-10 text-center text-[15px] text-ink-soft">اكتبي رسالة كما لو كنتِ زائرة جديدة.</p>}
          {turns.map((t, i) => (
            <div key={i} className={cx("flex", t.role === "user" ? "justify-start" : "justify-end")}>
              <p dir="auto" className={cx("max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-[15px] leading-7", t.role === "user" ? "rounded-ss-sm border border-line bg-white" : "rounded-se-sm bg-sand-deep/70")}>
                {t.content}
              </p>
            </div>
          ))}
          {busy && (
            <div className="flex justify-end">
              <p className="rounded-2xl bg-sand-deep/70 px-3.5 py-2 text-[15px] text-ink-soft">يكتب…</p>
            </div>
          )}
          <div ref={end} />
        </div>
        {sources.length > 0 && (
          <div className="border-t border-line bg-white/60 px-3.5 py-2.5">
            <p className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-ink-soft">
              <BookOpenIcon className="size-4" />المصادر المستخدمة في آخر ردّ
            </p>
            <ul className="flex flex-wrap gap-1.5">
              {sources.map((s) => (
                <li key={s.id} className="rounded-full bg-calm-wash px-2.5 py-0.5 text-xs text-calm-deep">
                  {s.title} · {Math.round(s.score * 100)}%
                </li>
              ))}
            </ul>
          </div>
        )}
        <form onSubmit={send} className="flex gap-2 border-t border-line p-3">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="اكتبي رسالة تجريبية" aria-label="رسالة تجريبية" className={inputCls} />
          <Btn type="submit" variant="primary" disabled={!text.trim() || busy} className="!px-3.5" aria-label="إرسال">
            <PaperAirplaneIcon className="size-5 -scale-x-100" />
          </Btn>
        </form>
      </Card>
    </aside>
  );
}
