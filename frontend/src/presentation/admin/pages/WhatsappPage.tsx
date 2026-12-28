"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  ArrowPathIcon, CheckCircleIcon, DevicePhoneMobileIcon, ExclamationTriangleIcon, InformationCircleIcon,
  PowerIcon, ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import type { WhatsappStatus } from "@/domain/admin/types";
import { fmtDate } from "@/domain/admin/labels";
import { get, post } from "@/infrastructure/admin/AdminHttpClient";
import { useResource } from "@/application/admin/useResource";
import {
  Btn, Card, ConfirmDialog, ErrorState, LoadingBlock, PageHeader, StaleNotice, StatusBadge, useToast, type StatusKey,
} from "@/presentation/admin/primitives";
import { AdsGuardDetails } from "@/presentation/admin/WhatsappGuard";

const STATE: Record<WhatsappStatus["state"], { label: string; status: StatusKey; hint: string }> = {
  connected: { label: "متصل", status: "connected", hint: "الجسر متصل بواتساب ويستقبل ويرسل الرسائل." },
  qr: { label: "بانتظار المسح", status: "pending", hint: "امسحي الرمز من واتساب على الهاتف الآن." },
  connecting: { label: "جارٍ الاتصال", status: "connecting", hint: "لحظات حتى يكتمل الاتصال بواتساب." },
  disconnected: { label: "غير متصل", status: "disconnected", hint: "لا يوجد رقم مربوط حاليًا." },
};

const digits = (s: string | null | undefined) => String(s || "").replace(/\D+/g, "");

export default function WhatsappPage() {
  const toast = useToast();
  const { data, error, staleError, loading, reload, refresh } = useResource(() => get<WhatsappStatus>("/admin/whatsapp/status"), [], 3000);
  const site = useResource(() => get<{ whatsapp_number: string | null }>("/public/config"), [], 60000);
  const [qrImg, setQrImg] = useState<{ qr: string; url: string } | null>(null);
  const img = qrImg && qrImg.qr === data?.qr ? qrImg.url : null;
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);

  useEffect(() => {
    let live = true;
    const qr = data?.state === "qr" ? data.qr : null;
    if (qr) {
      QRCode.toDataURL(qr, { width: 288, margin: 1, color: { dark: "#2b2620", light: "#ffffff" } })
        .then((url) => {
          if (live) setQrImg({ qr, url });
        })
        .catch(() => {});
    }
    return () => {
      live = false;
    };
  }, [data?.state, data?.qr]);

  async function act(key: "restart" | "logout") {
    setBusy(key);
    try {
      await post(`/admin/whatsapp/${key}`);
      toast("ok", key === "restart" ? "أُعيد تشغيل الجسر — إن لم يكن مربوطًا سيظهر رمز الربط جديد." : "سُجّل الخروج من واتساب على الجسر.");
      await refresh();
      reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّر تنفيذ الطلب");
    } finally {
      setBusy(null);
      setConfirmLogout(false);
    }
  }

  if (loading && !data) return <LoadingBlock label="جارٍ قراءة حالة جسر واتساب…" />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;

  const st = data ?? { state: "disconnected" as const, qr: null, phone: null };
  const meta = STATE[st.state];
  const connectedPhone = digits(st.phone);
  const sitePhone = digits(st.saved_number) || digits(site.data?.whatsapp_number);
  const waConnected = st.connected ?? st.state === "connected";
  const phoneMismatch = st.state === "connected" && connectedPhone && sitePhone && connectedPhone !== sitePhone;

  const diagnostics: [string, string][] = [
    ["الحالة", meta.label],
    ["الرقم المرتبط", st.phone ? `+${st.phone}` : "—"],
    ["الجلسة محفوظة", st.paired ? "نعم" : "لا"],
    ["طريقة الدخول", st.login === "lid" ? "معرّف مخفي (احتياطي)" : st.login === "phone" ? "رقم الهاتف" : "—"],
    ["متصل منذ", st.connected_since ? fmtDate(st.connected_since) : "—"],
    ["آخر انقطاع", st.last_disconnect ? `${st.last_disconnect.reason || "—"} (${st.last_disconnect.code ?? "—"}) · ${fmtDate(st.last_disconnect.at)}` : "—"],
    ["آخر نسخة احتياطية للجلسة", st.auth_backup_at ? fmtDate(st.auth_backup_at) : "—"],
    ["عدد النسخ الاحتياطية المحفوظة", String(st.auth_backups ?? 0)],
    ["آخر فحص حي", st.checked_at ? fmtDate(st.checked_at) : "—"],
    ["الرقم المحفوظ في الموقع", sitePhone ? `+${sitePhone}` : "—"],
  ];

  return (
    <>
      <PageHeader
        eyebrow="واتساب · جسر الجلسة"
        title="واتساب والجسر"
        subtitle="اربطي رقمكِ بالجسر ليردّ المساعد على رسائل واتساب ويستلمها حتى تتولّي أنتِ. الجلسة تُحفظ تلقائياً وتُستعاد إن فُقدت."
        actions={
          <StatusBadge status={meta.status} label={meta.label} />
        }
      />

      <StaleNotice message={staleError} />

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card title="حالة الاتصال" subtitle={meta.hint} icon={<DevicePhoneMobileIcon className="size-5" />} tone="sand">
            {st.state === "qr" && (
              <div className="flex flex-col items-center gap-4 text-center">
                <div className="grid size-72 place-items-center rounded-3xl border border-line bg-[#ffffff] p-2 shadow-[var(--jw-shadow-soft)]">
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img} alt="رمز الربط لربط واتساب" className="size-full" />
                  ) : (
                    <span className="animate-pulse text-ink-soft">جارٍ تجهيز الرمز…</span>
                  )}
                </div>
                <p className="max-w-sm text-[15px] leading-7 text-ink-soft">
                  يتجدّد الرمز تلقائياً أثناء انتهاء صلاحيته. امسحيه من واتساب الهاتف: <b className="text-ink">الإعدادات ← الأجهزة المرتبطة ← ربط جهاز</b>. لا تشاركيه مع أحد.
                </p>
                <p className="rounded-xl bg-calm-wash px-4 py-2.5 text-[13px] leading-6 text-calm-deep">
                  بعد المسح قد تمرّ ثوانٍ حتى يكتمل الاتصال — لا تغلقي الصفحة ولا تضغطي «تسجيل الخروج».
                </p>
              </div>
            )}
            {st.state === "connecting" && (
              <div className="flex flex-col items-center gap-3 py-10 text-ink-soft">
                <span className="size-9 animate-spin rounded-full border-4 border-sand-deep border-t-calm" aria-hidden="true" />
                جارٍ إتمام الاتصال…
              </div>
            )}
            {st.state === "connected" && (
              <div className="flex flex-col items-center gap-3 py-6 text-center">
                <span className="grid size-16 place-items-center rounded-full bg-calm-wash text-calm">
                  <CheckCircleIcon className="size-9" aria-hidden="true" />
                </span>
                <p className="text-lg font-semibold">الرقم متصل ويعمل</p>
                <p className="text-[1.3rem] font-semibold text-ink" dir="ltr">+{st.phone}</p>
                <p className="max-w-md text-[14px] leading-7 text-ink-soft">
                  الجلسة محفوظة تلقائياً مع نسخة احتياطية، ويُعاد الاتصال تلقائياً عند أي انقطاع مؤقت.
                </p>
                {phoneMismatch && (
                  <p role="alert" className="flex max-w-lg items-start gap-2 rounded-2xl border border-[#c9a27d] bg-[#f7efe4] px-4 py-3 text-start text-[14px] leading-6 text-ink">
                    <ExclamationTriangleIcon className="mt-0.5 size-5 shrink-0 text-bronze-deep" aria-hidden="true" />
                    <span>
                      تنبيه: الرقم المرتبط بالجسر <b dir="ltr">+{connectedPhone}</b> يختلف عن رقم واتساب المنشور في الموقع <b dir="ltr">+{sitePhone}</b>. الرسائل التي تصل من زر واتساب في الموقع تذهب إلى رقم الموقع، فلن يراها الجسر. اربطي الجسر برقم الموقع أو عدّلي رقم المساعد من صفحة «المساعد».
                    </span>
                  </p>
                )}
              </div>
            )}
            {st.state === "disconnected" && (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <span className="grid size-16 place-items-center rounded-full bg-sand text-ink-soft">
                  <DevicePhoneMobileIcon className="size-8" aria-hidden="true" />
                </span>
                <p className="font-semibold">لا يوجد رقم مربوط</p>
                <p className="max-w-sm text-[15px] leading-7 text-ink-soft">
                  اضغطي «إعادة تشغيل الجسر» لإظهار رمز الربط ثم امسحيه من واتساب.
                </p>
                {st.last_disconnect && (
                  <p className="rounded-xl bg-sand/70 px-4 py-2 text-[13px] leading-6 text-ink-soft">
                    آخر انقطاع: {st.last_disconnect.reason || "—"} ({st.last_disconnect.code ?? "—"}) · {fmtDate(st.last_disconnect.at)}
                  </p>
                )}
              </div>
            )}
          </Card>

          <Card title="ماذا يحدث الآن في الموقع والإعلانات" subtitle="أثر حالة الاتصال مباشرة على الزائرات والحملات — يتحدّث كل 3 ثوانٍ." icon={<ShieldCheckIcon className="size-5" />}>
            <dl className="mb-4 grid gap-x-8 gap-y-1 sm:grid-cols-2">
              {([
                ["حالة الموقع", waConnected ? "الرقم ظاهر والأزرار تعمل" : "الرقم مخفي والأزرار معطّلة"],
                ["رقم واتساب في الموقع", waConnected && st.site?.number ? `+${st.site.number}` : "مخفي الآن"],
                ["أزرار واتساب", st.site?.buttons_disabled === false || waConnected ? "تعمل" : "معطّلة"],
                ["آخر فحص حي", st.checked_at ? fmtDate(st.checked_at) : "—"],
              ] as [string, string][]).map(([k, v]) => (
                <div key={k} className="flex min-h-11 items-center justify-between gap-3 border-b border-line/60 py-1.5 text-[14px]">
                  <dt className="shrink-0 text-ink-soft">{k}</dt>
                  <dd className="min-w-0 truncate text-end font-medium text-ink" title={v}>{v}</dd>
                </div>
              ))}
            </dl>
            <h3 className="mb-2 text-[14px] font-semibold text-ink">حارس إعلانات Google Ads</h3>
            <AdsGuardDetails guard={st.ads_guard} />
          </Card>

          <Card title="تشخيص الجلسة" subtitle="كل ما يخصّ حفظ الجلسة وإعادة الاتصال — يتحدّث كل 3 ثوانٍ." icon={<ShieldCheckIcon className="size-5" />} tone="calm">
            <dl className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
              {diagnostics.map(([k, v]) => (
                <div key={k} className="flex min-h-11 items-center justify-between gap-3 border-b border-line/60 py-1.5 text-[14px]">
                  <dt className="shrink-0 text-ink-soft">{k}</dt>
                  <dd className="min-w-0 truncate text-end font-medium text-ink" title={v}>{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-calm-wash px-3.5 py-2.5 text-[13px] leading-6 text-calm-deep">
              <ShieldCheckIcon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              <span>
                حماية الجلسة: تُحفظ نسخة احتياطية من المصادقة تلقائياً وتُستعاد عند فقدانها، ولا تُحذف الجلسة عند انقطاع مؤقت (401 خلال فترة الربط يُعاد المحاولة فيه تلقائياً، مع دخول بديل بمعرّف مخفي عند الحاجة)، والجلسة المنتهية نهائياً تُعزل للتشخيص بدل حذفها.
              </span>
            </p>
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="إجراءات" icon={<ArrowPathIcon className="size-5" />}>
            <div className="space-y-2.5">
              <Btn className="w-full" loading={busy === "restart"} onClick={() => act("restart")}>
                <ArrowPathIcon className="size-5" />إعادة تشغيل الجسر
              </Btn>
              <Btn variant="danger" className="w-full" loading={busy === "logout"} onClick={() => setConfirmLogout(true)}>
                <PowerIcon className="size-5" />تسجيل الخروج من واتساب
              </Btn>
              <p className="flex items-start gap-2 rounded-xl bg-sand/60 px-3 py-2.5 text-[12px] leading-6 text-ink-soft">
                <InformationCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  «إعادة تشغيل» آمنة ولا تفصل الجلسة. «تسجيل الخروج» يفصل الجهاز من واتساب ويحتاج مسح رمز الربط جديد — لا تستخدميه إلا عند تغيير الرقم.
                </span>
              </p>
            </div>
          </Card>

          <Card title="طريقة الربط" icon={<DevicePhoneMobileIcon className="size-5" />}>
            <ol className="list-decimal space-y-2 ps-5 text-[14px] leading-7 text-ink-soft">
              <li>افتحي واتساب على الجوال الذي يحمل <b className="text-ink">رقم الموقع</b>.</li>
              <li>الإعدادات ← الأجهزة المرتبطة.</li>
              <li>اختاري «ربط جهاز» وامسحي الرمز الظاهر يساراً.</li>
              <li>انتظري ظهور «الرقم متصل ويعمل» — لا تضغطي أي إجراء أثناء الاتصال.</li>
            </ol>
            {sitePhone && (
              <p className="mt-3 rounded-xl border border-line bg-white/70 px-3 py-2 text-[13px] leading-6 text-ink-soft">
                رقم واتساب المنشور في الموقع الآن: <b dir="ltr" className="text-ink">+{sitePhone}</b>
                <br />
                يجب مسح الرمز من واتساب هذا الرقم تحديداً حتى تصل رسائل الموقع إلى الجسر.
              </p>
            )}
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={() => act("logout")}
        title="تسجيل الخروج من واتساب"
        confirmLabel="فصل الجلسة"
        danger
        loading={busy === "logout"}
      >
        <p>سيتم فصل جهاز الجسر من واتساب وإنهاء الجلسة نهائيًا، وستحتاجين إلى مسح رمز الربط جديد لإعادة الربط.</p>
        <p className="mt-2 text-[13px] text-ink-soft">إذا كانت المشكلة مجرد انقطاع مؤقت، استخدمي «إعادة تشغيل الجسر» بدلًا من ذلك — فهي لا تفصل الجلسة.</p>
      </ConfirmDialog>
    </>
  );
}
