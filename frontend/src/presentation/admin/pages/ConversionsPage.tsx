"use client";

import { useMemo, useState } from "react";
import { MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/24/outline";
import type { Conversion, ConversionType, ConversationItem, Paginated } from "@/domain/admin/types";
import { CONVERSION_LABEL, contactTitle, fmtDate } from "@/domain/admin/labels";
import { get, post } from "@/infrastructure/admin/AdminHttpClient";
import { useResource } from "@/application/admin/useResource";
import { useDateRange } from "@/presentation/admin/date-range";
import {
  Badge, Btn, Card, Dialog, EmptyState, ErrorState, Field, LoadingBlock, PageHeader, StaleNotice, inputCls, useToast,
} from "@/presentation/admin/primitives";
import SheetsConnect from "@/presentation/admin/pages/SheetsConnect";
import AdsGuide from "@/presentation/admin/pages/AdsGuide";

/** ما يُكتب في سجل الورقة، وما يُكتب في ملف Ads (يتطلب معرّف نقرة). */
const SHEET_TYPES: ConversionType[] = ["whatsapp_click", "whatsapp_conversation", "booking_requested", "booked", "paid_customer"];
const ADS_TYPES: ConversionType[] = ["whatsapp_conversation", "booked", "paid_customer"];

function WriteState({ done, expected }: { done: string | null; expected: boolean }) {
  if (done) return <span className="text-calm">✓ كُتب</span>;
  return <span className="text-ink-soft">{expected ? "بانتظار" : "—"}</span>;
}

export default function ConversionsPage() {
  const [type, setType] = useState<"" | ConversionType>("");
  const { qs } = useDateRange();
  const { data, error, staleError, loading, reload } = useResource(() => get<Conversion[]>(`/admin/conversions?${qs}${type ? `&type=${type}` : ""}`), [type, qs]);
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data ?? []).filter((c) => {
      if (!q) return true;
      const label = CONVERSION_LABEL[c.type] ?? "";
      return `${c.id} ${c.conversation_id} ${c.gclid ?? ""} ${c.type} ${label}`.toLowerCase().includes(q);
    });
  }, [data, query]);

  const summary = useMemo(() => {
    const list = data ?? [];
    const synced = list.filter((c) => c.sheet_synced_at).length;
    const adsSynced = list.filter((c) => c.ads_synced_at).length;
    const withGclid = list.filter((c) => c.gclid).length;
    const totalValue = list.reduce((sum, c) => sum + (c.value ?? 0), 0);
    const byType = list.reduce<Record<string, number>>((acc, c) => {
      acc[c.type] = (acc[c.type] ?? 0) + 1;
      return acc;
    }, {});
    return { total: list.length, synced, adsSynced, withGclid, totalValue, byType };
  }, [data]);

  return (
    <>
      <PageHeader
        title="سجل التحويلات"
        subtitle="كل إحالة ناجحة تُكتب تلقائياً في ورقتكِ ثم تصل Google Ads، فيتعلّم أي إعلان يجلب العميلات الفعليات."
        actions={
          <Btn variant="primary" onClick={() => setAdding(true)}>
            <PlusIcon className="size-5" />تسجيل دفعة أو تحويل
          </Btn>
        }
      />

      <SheetsConnect />
      <AdsGuide />

      <StaleNotice message={staleError} />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="!p-4">
          <p className="text-[13px] text-ink-soft">إجمالي التحويلات (الفترة)</p>
          <p className="mt-1 text-[1.6rem] font-semibold tabular-nums">{summary.total}</p>
        </Card>
        <Card className="!p-4">
          <p className="text-[13px] text-ink-soft">حملت gclid</p>
          <p className="mt-1 text-[1.6rem] font-semibold tabular-nums">{summary.withGclid}</p>
          <p className="text-[12px] text-ink-soft">صالحة للإرسال لـGoogle Ads</p>
        </Card>
        <Card className="!p-4">
          <p className="text-[13px] text-ink-soft">كُتبت في الورقة</p>
          <p className="mt-1 text-[1.6rem] font-semibold tabular-nums">{summary.synced}</p>
        </Card>
        <Card className="!p-4">
          <p className="text-[13px] text-ink-soft">إجمالي القيمة المسجّلة</p>
          <p className="mt-1 text-[1.6rem] font-semibold tabular-nums">{summary.totalValue}</p>
        </Card>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h2 className="me-2 font-semibold">سجل الإحالات</h2>
        <select aria-label="النوع" value={type} onChange={(e) => setType(e.target.value as "" | ConversionType)} className={inputCls + " !w-auto"}>
          <option value="">كل الأنواع</option>
          {Object.entries(CONVERSION_LABEL).map(([k, l]) => (
            <option key={k} value={k}>{l}{summary.byType[k] ? ` (${summary.byType[k]})` : ""}</option>
          ))}
        </select>
        <div className="relative ms-auto w-full sm:w-72">
          <MagnifyingGlassIcon className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-ink-soft" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث برقم المحادثة أو gclid أو النوع"
            aria-label="بحث في التحويلات"
            className={inputCls + " !ps-10"}
          />
        </div>
      </div>

      <Card pad={false}>
        {loading && !data ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !data?.length ? (
          <EmptyState title="لا تحويلات بعد" text="ستظهر هنا النقرات والمحادثات والحجوزات القادمة من الإعلانات." />
        ) : !rows.length ? (
          <EmptyState title="لا نتائج للبحث" text="جرّبي مسح نص البحث أو تغيير النوع." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] text-[15px]">
              <thead>
                <tr className="border-b border-line bg-sand/50 text-[13px] text-ink-soft">
                  <th className="px-4 py-2.5 text-start font-medium">النوع</th>
                  <th className="px-2 py-2.5 text-start font-medium">المحادثة</th>
                  <th className="px-2 py-2.5 text-start font-medium">gclid</th>
                  <th className="px-2 py-2.5 text-end font-medium">القيمة</th>
                  <th className="px-2 py-2.5 text-start font-medium">الوقت</th>
                  <th className="px-2 py-2.5 text-start font-medium">السجل</th>
                  <th className="px-4 py-2.5 text-start font-medium">ملف Ads</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} className="border-b border-line/70 last:border-0">
                    <td className="px-4 py-3">
                      <Badge tone={c.type === "booked" || c.type === "paid_customer" ? "calm" : c.type === "whatsapp_conversation" || c.type === "qualified_lead" ? "bronze" : "neutral"}>
                        {CONVERSION_LABEL[c.type]}
                      </Badge>
                    </td>
                    <td className="px-2 py-3 tabular-nums">#{c.conversation_id}</td>
                    <td className="max-w-40 truncate px-2 py-3 text-[13px] text-ink-soft" dir="ltr" style={{ textAlign: "right" }} title={c.gclid ?? ""}>
                      {c.gclid ?? "—"}
                    </td>
                    <td className="px-2 py-3 text-end tabular-nums">{c.value != null ? `${c.value} ${c.currency}` : "—"}</td>
                    <td className="px-2 py-3 text-ink-soft">{fmtDate(c.occurred_at)}</td>
                    <td className="px-2 py-3 text-[14px]"><WriteState done={c.sheet_synced_at} expected={SHEET_TYPES.includes(c.type)} /></td>
                    <td className="px-4 py-3 text-[14px]"><WriteState done={c.ads_synced_at} expected={ADS_TYPES.includes(c.type) && !!c.gclid} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <AddDialog open={adding} onClose={() => setAdding(false)} onDone={() => { setAdding(false); reload(); }} />
    </>
  );
}

function AddDialog({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const convs = useResource(() => (open ? get<Paginated<ConversationItem>>("/admin/conversations") : Promise.resolve(null)), [open]);
  const [cid, setCid] = useState("");
  const [type, setType] = useState<ConversionType>("booked");
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!cid) {
      toast("err", "اختاري المحادثة");
      return;
    }
    setBusy(true);
    try {
      await post("/admin/conversions", { conversation_id: Number(cid), type, ...(value ? { value: Number(value) } : {}) });
      toast("ok", "سُجّل التحويل");
      setCid("");
      setValue("");
      onDone();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّر التسجيل");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="تسجيل تحويل يدوي"
      footer={
        <>
          <Btn onClick={onClose}>إلغاء</Btn>
          <Btn variant="primary" loading={busy} onClick={submit}>تسجيل</Btn>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="المحادثة" htmlFor="ac">
          <select id="ac" value={cid} onChange={(e) => setCid(e.target.value)} className={inputCls}>
            <option value="">{convs.loading ? "جارٍ التحميل…" : "اختاري…"}</option>
            {convs.data?.data.map((c) => (
              <option key={c.id} value={c.id}>
                {contactTitle(c)} · {c.ref_code}
              </option>
            ))}
          </select>
        </Field>
        <Field label="نوع التحويل" htmlFor="at">
          <select id="at" value={type} onChange={(e) => setType(e.target.value as ConversionType)} className={inputCls}>
            {Object.entries(CONVERSION_LABEL).map(([k, l]) => (
              <option key={k} value={k}>{l}</option>
            ))}
          </select>
        </Field>
        <Field label="القيمة (اختياري)" htmlFor="av" hint="قيمة الجلسة إن كانت حجزاً، لتعرف Google أيّ الحملات أنفع.">
          <input id="av" inputMode="decimal" dir="ltr" value={value} onChange={(e) => setValue(e.target.value)} className={inputCls + " text-left"} />
        </Field>
      </div>
    </Dialog>
  );
}
