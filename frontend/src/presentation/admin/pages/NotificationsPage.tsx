"use client";

import { useEffect, useState } from "react";
import { ArrowDownTrayIcon, BellAlertIcon, CheckCircleIcon, DevicePhoneMobileIcon } from "@heroicons/react/24/outline";
import type { PushConfig } from "@/domain/admin/types";
import { get, post, put } from "@/infrastructure/admin/AdminHttpClient";
import { useResource } from "@/application/admin/useResource";
import { chime, setSoundEnabled, soundEnabled } from "@/lib/chime";
import {
  PUSH_CATEGORIES, PushPrefs, currentSubscription, disablePush, enablePush, loadPrefs, pushSupported, registerAdminSW, savePrefs,
} from "@/lib/push";
import {
  Badge, Btn, Card, ErrorState, LoadingBlock, PageHeader, Switch, useToast,
} from "@/presentation/admin/primitives";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export default function NotificationsPage() {
  const toast = useToast();
  const cfg = useResource(() => get<PushConfig>("/admin/push/config"), []);
  const [supported, setSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [subscribed, setSubscribed] = useState(false);
  const [prefs, setPrefs] = useState<PushPrefs>(loadPrefs);
  const [sound, setSound] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [installEvt, setInstallEvt] = useState<InstallEvent | null>(null);
  const [standalone, setStandalone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      const ok = pushSupported();
      setSupported(ok);
      setSound(soundEnabled());
      setStandalone(window.matchMedia("(display-mode: standalone)").matches);
      if (ok) {
        setPermission(Notification.permission);
        void registerAdminSW();
        void currentSubscription().then((s) => setSubscribed(!!s));
      }
    }, 0);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as InstallEvent);
    };
    const onInstalled = () => {
      setInstallEvt(null);
      setStandalone(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      clearTimeout(t);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!installEvt) return;
    await installEvt.prompt();
    setInstallEvt(null);
  }
  async function enable() {
    if (!cfg.data?.public_key) return;
    setBusy("enable");
    try {
      await enablePush(cfg.data.public_key, prefs);
      setSubscribed(true);
      setPermission(Notification.permission);
      toast("ok", "فُعّلت الإشعارات على هذا الجهاز.");
      cfg.reload();
    } catch (e) {
      setPermission(typeof Notification !== "undefined" ? Notification.permission : "default");
      toast("err", e instanceof Error ? e.message : "تعذّر التفعيل");
    } finally {
      setBusy(null);
    }
  }
  async function disable() {
    setBusy("disable");
    try {
      await disablePush();
      setSubscribed(false);
      toast("ok", "أُوقفت الإشعارات على هذا الجهاز.");
      cfg.reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّر الإيقاف");
    } finally {
      setBusy(null);
    }
  }
  async function test() {
    setBusy("test");
    try {
      const r = await post<{ sent: number }>("/admin/push/test");
      toast(r.sent ? "ok" : "err", r.sent ? "أُرسل إشعار تجريبي، يجب أن يصلكِ الآن." : "لم يصل لأي جهاز. فعّلي الإشعارات أولاً.");
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّر الإرسال");
    } finally {
      setBusy(null);
    }
  }
  async function toggle(key: keyof PushPrefs, on: boolean) {
    const next = { ...prefs, [key]: on };
    setPrefs(next);
    savePrefs(next);
    const sub = await currentSubscription();
    if (sub) await put("/admin/push/prefs", { endpoint: sub.endpoint, prefs: next }).catch(() => toast("err", "تعذّر حفظ الاختيار على الخادم"));
  }

  if (cfg.loading && !cfg.data) return <LoadingBlock />;
  if (cfg.error || !cfg.data) return <ErrorState message={cfg.error ?? "تعذّر التحميل"} onRetry={cfg.reload} />;

  const keyReady = !!cfg.data.public_key;
  const blocked = permission === "denied";

  return (
    <>
      <PageHeader eyebrow="الإعدادات · تنبيهات الجهاز" title="التنبيهات والتثبيت" subtitle="ثبّتي اللوحة على هاتفكِ كتطبيق، وتصلكِ إشعارات فورية بصوت عن كل ما يحدث." />

      <Card tone="sand" className="mb-6">
        <h2 className="flex items-center gap-2 font-semibold">
          <DevicePhoneMobileIcon className="size-5 text-bronze" aria-hidden="true" />الخطوة 1 · تثبيت اللوحة على هاتفكِ
        </h2>
        {standalone ? (
          <p className="mt-3 flex items-center gap-2 text-[15px] text-calm-deep">
            <CheckCircleIcon className="size-5" aria-hidden="true" />اللوحة مثبّتة وتعمل كتطبيق على هذا الجهاز.
          </p>
        ) : (
          <div className="mt-3 space-y-3 text-[15px] leading-7">
            {installEvt ? (
              <Btn variant="primary" onClick={install}>
                <ArrowDownTrayIcon className="size-5" />تثبيت اللوحة على هذا الجهاز
              </Btn>
            ) : (
              <p className="text-ink-soft">
                افتحي هذه الصفحة في <b className="text-ink">Chrome على أندرويد</b> (من الرابط نفسه للوحة)، ثم القائمة <b className="text-ink">⋮</b> ← <b className="text-ink">«تثبيت التطبيق»</b> أو «إضافة إلى الشاشة الرئيسية». يظهر زر التثبيت هنا تلقائياً حين يسمح به المتصفح.
              </p>
            )}
            <p className="text-[13px] text-ink-soft">يُثبَّت بأيقونة مستقلة وبلا شريط متصفح، ويقتصر على لوحة التحكم فقط.</p>
          </div>
        )}
      </Card>

      <Card tone="calm" className="mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="flex items-center gap-2 font-semibold">
            <BellAlertIcon className="size-5 text-bronze" aria-hidden="true" />الخطوة 2 · تفعيل الإشعارات على هذا الجهاز
          </h2>
          {subscribed && <Badge tone="success">مفعّلة</Badge>}
          <p className="ms-auto text-[13px] text-ink-soft">
            أجهزة مشتركة: <b className="tabular-nums text-ink">{cfg.data.devices}</b>
          </p>
        </div>

        {!supported && <p className="mt-3 rounded-xl bg-sand/60 px-3 py-2 text-[14px]">هذا المتصفح لا يدعم إشعارات الدفع. استعملي Chrome على أندرويد.</p>}
        {!keyReady && <p role="alert" className="mt-3 rounded-xl bg-danger/10 px-3 py-2 text-[14px] text-danger">الإشعارات غير مهيّأة على الخادم بعد (مفاتيح VAPID).</p>}
        {blocked && (
          <p role="alert" className="mt-3 rounded-xl bg-danger/10 px-3 py-2 text-[14px] text-danger">
            الإشعارات محظورة لهذا الموقع في المتصفح: اضغطي على قفل العنوان ← إعدادات الموقع ← الإشعارات ← السماح.
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {!subscribed ? (
            <Btn variant="primary" loading={busy === "enable"} onClick={enable} disabled={!supported || !keyReady || blocked}>
              تفعيل الإشعارات
            </Btn>
          ) : (
            <>
              <Btn variant="primary" loading={busy === "test"} onClick={test}>إرسال إشعار تجريبي</Btn>
              <Btn variant="ghost" loading={busy === "disable"} onClick={disable}>إيقاف على هذا الجهاز</Btn>
            </>
          )}
        </div>

        <ul className="mt-5 divide-y divide-line/70">
          {PUSH_CATEGORIES.map((c) => (
            <li key={c.key} className="flex items-center gap-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-medium">{c.label}</p>
                <p className="text-[13px] leading-6 text-ink-soft">{c.hint}</p>
              </div>
              <Switch checked={prefs[c.key]} onChange={(v) => toggle(c.key, v)} label={c.label} />
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[13px] leading-6 text-ink-soft">صوت الإشعار على أندرويد هو صوت إشعارات هاتفكِ نفسه (يُغيَّر من إعدادات الهاتف ← التطبيقات ← الإشعارات). تنبيهات الأمان تهتز بنمط أطول وتبقى ظاهرة.</p>
      </Card>

      <Card>
        <h2 className="font-semibold">الصوت داخل اللوحة</h2>
        <div className="mt-3 flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-medium">نغمة عند وصول زائر جديد والتبويب مفتوح</p>
            <p className="text-[13px] leading-6 text-ink-soft">مع إشعار على الشاشة. المتصفح قد يتطلب نقرة واحدة في اللوحة قبل أول نغمة.</p>
          </div>
          <Btn variant="ghost" onClick={chime}>تجربة</Btn>
          <Switch checked={sound} onChange={(v) => { setSound(v); setSoundEnabled(v); }} label="نغمة داخل اللوحة" />
        </div>
      </Card>
    </>
  );
}
