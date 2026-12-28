"use client";

import { useState } from "react";
import type { SheetsStatus } from "@/domain/admin/types";
import { fmtDate } from "@/domain/admin/labels";
import { ApiError, del, get, post, put } from "@/infrastructure/admin/AdminHttpClient";
import { useResource } from "@/application/admin/useResource";
import {
  Badge, Btn, Card, ErrorState, Field, LoadingBlock, inputCls, useToast,
} from "@/presentation/admin/primitives";

/** الربط الافتراضي: التطبيق يكتب كل إحالة في ورقتين لحظة وقوعها (سجلّكِ + ملف الإعلانات) بحساب خدمة تشاركينه الورقة. */
export default function SheetsConnect() {
  const toast = useToast();
  const { data, error, loading, reload } = useResource(() => get<SheetsStatus>("/admin/sheets"), []);
  const [editing, setEditing] = useState(false);
  const [json, setJson] = useState("");
  const [sheet, setSheet] = useState("");
  const [tab, setTab] = useState("الورقة1");
  const [adsSheet, setAdsSheet] = useState("");
  const [adsTab, setAdsTab] = useState("الإعلانات");
  const [currency, setCurrency] = useState("USD");
  const [busy, setBusy] = useState<string | null>(null);
  const [formErr, setFormErr] = useState<string | null>(null);
  const [confirmRebuild, setConfirmRebuild] = useState(false);

  async function connect() {
    setBusy("save");
    setFormErr(null);
    try {
      const r = await put<{ title: string; tab: string; ads_title: string }>("/admin/sheets", {
        ...(json.trim() ? { credentials: json } : {}),
        sheet_id: sheet || data?.sheet_id || "",
        tab_name: tab,
        ads_sheet_id: adsSheet || "",
        ads_tab_name: adsTab,
        ads_currency: currency,
      });
      toast("ok", `رُبطت الورقة «${r.title}»، وملف الإعلانات «${r.ads_title}».`);
      setJson("");
      setEditing(false);
      reload();
    } catch (e) {
      const m = e instanceof ApiError && e.errors ? Object.values(e.errors).flat()[0] : null;
      setFormErr(m ?? (e instanceof Error ? e.message : "تعذّر الربط"));
    } finally {
      setBusy(null);
    }
  }
  async function backfill() {
    setBusy("fill");
    try {
      const r = await post<{ sent: number; failed: number; pending: number }>("/admin/sheets/backfill");
      toast(r.failed ? "err" : "ok", `كُتب ${r.sent} صفاً${r.failed ? `، وتعذّر ${r.failed}` : ""}. المتبقي ${r.pending}.`);
      reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّرت الكتابة");
    } finally {
      setBusy(null);
    }
  }
  async function rebuild() {
    setBusy("rebuild");
    try {
      const r = await post<{ rows: number; ads_rows: number }>("/admin/sheets/rebuild");
      toast("ok", `أُعيدت كتابة الورقتين: ${r.rows} في السجل، و${r.ads_rows} في ملف الإعلانات.`);
      setConfirmRebuild(false);
      reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّرت إعادة البناء");
    } finally {
      setBusy(null);
    }
  }
  async function disconnect() {
    setBusy("del");
    try {
      await del("/admin/sheets");
      toast("ok", "فُصلت الورقة وحُذف المفتاح.");
      reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّر الفصل");
    } finally {
      setBusy(null);
    }
  }

  if (loading && !data) return <Card className="mb-5"><LoadingBlock /></Card>;
  if (error || !data) return <Card className="mb-5"><ErrorState message={error ?? "تعذّر تحميل الربط"} onRetry={reload} /></Card>;

  const showForm = !data.connected || editing;
  return (
    <Card className="mb-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-semibold">الخطوة 1 · ربط ورقتكِ (يعمل تلقائياً)</h2>
        {data.connected && <Badge tone={data.last_error ? "warning" : "success"}>{data.last_error ? "يحتاج انتباهاً" : "متصل"}</Badge>}
        {data.connected && (
          <p className="text-[14px] leading-6 text-ink-soft">
            {data.pending ? `${data.pending} بانتظار الكتابة` : "كل الإحالات مكتوبة"}
            {data.last_synced_at ? ` · آخر كتابة ${fmtDate(data.last_synced_at)}` : ""}
          </p>
        )}
      </div>

      {data.connected && !showForm && (
        <div className="mt-3 space-y-1 text-[15px] leading-7">
          <p>حساب الخدمة: <span dir="ltr" className="font-medium">{data.service_account_email}</span></p>
          <p>
            سجلّكِ: تبويب <b>{data.tab_name}</b> · ملف الإعلانات: تبويب <b dir="ltr">{data.ads_tab_name}</b>
            {data.ads_sheet_id ? " في ملف منفصل" : " في الملف نفسه"} · عملة Google Ads: <b dir="ltr">{data.ads_currency}</b>
          </p>
          {data.last_error && <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-[14px] text-danger">{data.last_error}</p>}
          <div className="flex flex-wrap gap-2 pt-2">
            <Btn variant="primary" loading={busy === "fill"} onClick={backfill} disabled={!data.pending}>كتابة المتأخر الآن</Btn>
            <Btn
              onClick={() => {
                setEditing(true);
                setSheet("");
                setAdsSheet("");
                setTab(data.tab_name ?? "الورقة1");
                setAdsTab(data.ads_tab_name ?? "الإعلانات");
                setCurrency(data.ads_currency ?? "USD");
              }}
            >
              تغيير الإعدادات أو المفتاح
            </Btn>
            <Btn variant="danger" loading={busy === "del"} onClick={disconnect}>فصل</Btn>
          </div>
          <div className="pt-3">
            {!confirmRebuild ? (
              <Btn variant="ghost" onClick={() => setConfirmRebuild(true)}>إعادة بناء الورقتين من جديد</Btn>
            ) : (
              <div className="rounded-xl border border-bronze/40 bg-sand/60 p-3">
                <p className="text-[14px] leading-6">سيُمسح محتوى التبويبين (الأعمدة A–Z) ثم تُكتب العناوين وكل الإحالات الفعلية من جديد مرتبة بالزمن. التنسيق يبقى. هل تتابعين؟</p>
                <div className="mt-2 flex gap-2">
                  <Btn variant="bronze" loading={busy === "rebuild"} onClick={rebuild}>نعم، أعيدي الكتابة</Btn>
                  <Btn variant="ghost" onClick={() => setConfirmRebuild(false)}>إلغاء</Btn>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {showForm && (
        <div className="mt-4 space-y-4">
          <p className="text-[15px] leading-7 text-ink-soft">
            شاركي ورقتكِ (وملف الإعلانات إن أنشأتِه) بصلاحية «محرّر» مع بريد حساب الخدمة (الحقل <span dir="ltr">client_email</span> داخل ملف JSON، وينتهي بـ <span dir="ltr">iam.gserviceaccount.com</span>)، ثم الصقي المحتوى هنا. يُخزَّن المفتاح مشفَّراً ولا يظهر بعد الحفظ.
          </p>
          <Field label="محتوى ملف JSON لحساب الخدمة" htmlFor="sj" hint={data.connected ? "اتركيه فارغاً للإبقاء على المفتاح الحالي." : undefined}>
            <textarea
              id="sj"
              rows={4}
              dir="ltr"
              spellCheck={false}
              autoComplete="off"
              value={json}
              onChange={(e) => setJson(e.target.value)}
              placeholder='{"type": "service_account", …}'
              className={inputCls + " text-left font-mono text-[12px]"}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="رابط ورقة السجل أو معرّفها" htmlFor="ss">
              <input id="ss" dir="ltr" value={sheet} onChange={(e) => setSheet(e.target.value)} placeholder="https://docs.google.com/spreadsheets/d/…" className={inputCls + " text-left"} />
            </Field>
            <Field label="اسم تبويب السجل" htmlFor="st">
              <input id="st" value={tab} onChange={(e) => setTab(e.target.value)} className={inputCls} />
            </Field>
            <Field label="ملف الإعلانات المنفصل (موصى به)" htmlFor="as" hint="أنشئي ملف جداول بيانات جديداً باسم «ملف إعلانات JW» وشاركيه مع حساب الخدمة. اتركيه فارغاً لاستعمال الملف نفسه بتبويب جديد.">
              <input id="as" dir="ltr" value={adsSheet} onChange={(e) => setAdsSheet(e.target.value)} placeholder="رابط ملف الإعلانات" className={inputCls + " text-left"} />
            </Field>
            <Field label="اسم تبويب ملف الإعلانات" htmlFor="at" hint="يُنشأ تلقائياً إن لم يوجد.">
              <input id="at" dir="ltr" value={adsTab} onChange={(e) => setAdsTab(e.target.value)} className={inputCls + " text-left"} />
            </Field>
            <Field label="عملة حساب Google Ads" htmlFor="ac" hint="رمز العملة بثلاثة أحرف (كالريال السعودي أو الدولار الأمريكي). يجب أن يطابق عملة حسابكِ.">
              <input id="ac" dir="ltr" maxLength={3} value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} className={inputCls + " text-left"} />
            </Field>
          </div>
          {formErr && <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-[14px] text-danger">{formErr}</p>}
          <div className="flex flex-wrap gap-2">
            <Btn variant="primary" loading={busy === "save"} onClick={connect} disabled={(!json.trim() && !data.connected) || (!sheet.trim() && !data.sheet_id)}>
              حفظ واختبار الاتصال
            </Btn>
            {data.connected && (
              <Btn variant="ghost" onClick={() => { setEditing(false); setFormErr(null); }}>إلغاء</Btn>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
