"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { ArrowPathIcon, CheckCircleIcon, DevicePhoneMobileIcon, PowerIcon } from "@heroicons/react/24/outline";
import type { WhatsappStatus } from "@/domain/admin/types";
import { get, post } from "@/infrastructure/admin/AdminHttpClient";
import { useResource } from "@/application/admin/useResource";
import {
  Badge, Btn, Card, ErrorState, LoadingBlock, PageHeader, Spinner, StaleNotice, useToast,
} from "@/presentation/admin/primitives";

const STATE: Record<WhatsappStatus["state"], { label: string; tone: "calm" | "bronze" | "danger" | "neutral" }> = {
  connected: { label: "متصل", tone: "calm" },
  qr: { label: "بانتظار المسح", tone: "bronze" },
  connecting: { label: "جارٍ الاتصال", tone: "bronze" },
  disconnected: { label: "غير متصل", tone: "danger" },
};

export default function WhatsappPage() {
  const toast = useToast();
  const { data, error, staleError, loading, reload, refresh } = useResource(() => get<WhatsappStatus>("/admin/whatsapp/status"), [], 3000);
  const [qrImg, setQrImg] = useState<{ qr: string; url: string } | null>(null);
  const img = qrImg && qrImg.qr === data?.qr ? qrImg.url : null;
  const [busy, setBusy] = useState<string | null>(null);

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
      toast("ok", key === "restart" ? "أُعيد تشغيل الجسر" : "سُجّل الخروج من واتساب");
      await refresh();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّر تنفيذ الطلب");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader title="واتساب والجسر" subtitle="اربطي رقمكِ بالجسر المحلي ليستقبل المساعد الرسائل ويرد عليها حتى تتولّي أنتِ." />
      <StaleNotice message={staleError} />
      {loading && !data ? (
        <LoadingBlock />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data && (
        <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
          <Card className="min-h-80">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-semibold">حالة الاتصال</h2>
              <Badge tone={STATE[data.state].tone}>{STATE[data.state].label}</Badge>
            </div>
            {data.state === "qr" && (
              <div className="flex flex-col items-center gap-4 text-center">
                <div className="grid size-72 place-items-center rounded-2xl border border-line bg-white p-2">
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img} alt="رمز QR لربط واتساب" className="size-full" />
                  ) : (
                    <Spinner className="size-8 text-ink-soft" />
                  )}
                </div>
                <p className="max-w-sm text-[15px] leading-7 text-ink-soft">يتجدد الرمز تلقائياً كل دقيقة تقريباً. لا تشاركيه مع أحد.</p>
              </div>
            )}
            {data.state === "connecting" && (
              <div className="flex flex-col items-center gap-3 py-10 text-ink-soft">
                <Spinner className="size-8" />
                جارٍ إتمام الاتصال…
              </div>
            )}
            {data.state === "connected" && (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <span className="grid size-16 place-items-center rounded-full bg-calm-wash text-calm">
                  <CheckCircleIcon className="size-9" />
                </span>
                <p className="text-lg font-semibold">الرقم متصل ويعمل</p>
                <p className="text-ink-soft" dir="ltr">{data.phone}</p>
              </div>
            )}
            {data.state === "disconnected" && (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <span className="grid size-16 place-items-center rounded-full bg-sand text-ink-soft">
                  <DevicePhoneMobileIcon className="size-8" />
                </span>
                <p className="font-semibold">لا يوجد رقم مربوط</p>
                <p className="max-w-sm text-[15px] leading-7 text-ink-soft">اضغطي «إعادة تشغيل الجسر» لإظهار رمز QR ثم امسحيه من واتساب.</p>
              </div>
            )}
            {error && (
              <p role="alert" className="mt-4 rounded-xl bg-[#f6e6e2] px-3 py-2 text-[14px] text-danger">
                تعذّر تحديث الحالة: {error}
              </p>
            )}
          </Card>

          <div className="space-y-4">
            <Card>
              <h2 className="mb-3 font-semibold">إجراءات</h2>
              <div className="space-y-2">
                <Btn className="w-full" loading={busy === "restart"} onClick={() => act("restart")}>
                  <ArrowPathIcon className="size-5" />إعادة تشغيل الجسر
                </Btn>
                <Btn variant="danger" className="w-full" loading={busy === "logout"} disabled={data.state === "disconnected"} onClick={() => act("logout")}>
                  <PowerIcon className="size-5" />تسجيل الخروج من واتساب
                </Btn>
              </div>
            </Card>
            <Card className="!bg-sand/50">
              <h2 className="mb-2 font-semibold">طريقة الربط</h2>
              <ol className="list-decimal space-y-1.5 ps-5 text-[15px] leading-7 text-ink-soft">
                <li>افتحي واتساب على جوالكِ.</li>
                <li>الإعدادات ← الأجهزة المرتبطة.</li>
                <li>اختاري «ربط جهاز» وامسحي الرمز.</li>
              </ol>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
