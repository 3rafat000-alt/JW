"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowPathIcon, BellAlertIcon, Cog6ToothIcon, DevicePhoneMobileIcon, EyeIcon, PaintBrushIcon, ShieldCheckIcon,
  SpeakerWaveIcon,
} from "@heroicons/react/24/outline";
import type { AssistantSettings, WhatsappStatus } from "@/domain/admin/types";
import { get, put } from "@/infrastructure/admin/AdminHttpClient";
import { useResource } from "@/application/admin/useResource";
import { chime, setSoundEnabled, soundEnabled } from "@/lib/chime";
import {
  Badge, Btn, Card, ErrorState, Field, LoadingBlock, PageHeader, Switch, inputCls, useToast,
} from "@/presentation/admin/primitives";

const DENSITY_KEY = "jw_admin_density";
const DESC_KEY = "jw_admin_descriptions";

function applyUiPrefs(density: "comfortable" | "compact", showDesc: boolean) {
  try {
    localStorage.setItem(DENSITY_KEY, density);
    localStorage.setItem(DESC_KEY, showDesc ? "on" : "off");
    const root = document.querySelector(".admin-root");
    if (root) {
      root.setAttribute("data-density", density);
      root.setAttribute("data-nav-desc", showDesc ? "on" : "off");
    }
  } catch {
    /* ignore */
  }
}

export default function SettingsPage() {
  const toast = useToast();
  const { data, error, loading, reload, setData } = useResource(() => get<AssistantSettings>("/admin/assistant"), []);
  const wa = useResource(() => get<WhatsappStatus>("/admin/whatsapp/status"), [], 30000);
  const [form, setForm] = useState<AssistantSettings | null>(null);
  const [saving, setSaving] = useState(false);

  // تفضيلات العرض المحلية (في متصفح هذا الجهاز)
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");
  const [showDesc, setShowDesc] = useState(true);
  const [sound, setSound] = useState(true);

  useEffect(() => {
    try {
      const d = localStorage.getItem(DENSITY_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (d === "compact" || d === "comfortable") setDensity(d);
      const desc = localStorage.getItem(DESC_KEY);
      setShowDesc(desc !== "off");
    } catch {
      /* ignore */
    }
    setSound(soundEnabled());
  }, []);

  useEffect(() => {
    if (data && !form) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setForm({ ...data, owner_alert_number: data.owner_alert_number ?? "" });
    }
  }, [data, form]);

  if (loading && !data) return <LoadingBlock label="جارٍ تحميل الإعدادات…" />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!form) return null;

  const dirty = JSON.stringify(form) !== JSON.stringify({ ...data, owner_alert_number: data?.owner_alert_number ?? "" });
  const set = <K extends keyof AssistantSettings>(k: K, v: AssistantSettings[K]) => setForm({ ...form, [k]: v });

  async function save() {
    if (!form) return;
    setSaving(true);
    try {
      const payload: AssistantSettings = {
        ...form,
        owner_alert_number: (form.owner_alert_number ?? "").replace(/\D+/g, ""),
        whatsapp_number: form.whatsapp_number.trim(),
      };
      const r = await put<AssistantSettings>("/admin/assistant", payload);
      setData(r);
      setForm({ ...r, owner_alert_number: r.owner_alert_number ?? "" });
      toast("ok", "حُفظت الإعدادات وطُبّقت فوراً");
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّر الحفظ");
    } finally {
      setSaving(false);
    }
  }

  function saveUi(nextDensity = density, nextDesc = showDesc, nextSound = sound) {
    setDensity(nextDensity);
    setShowDesc(nextDesc);
    setSound(nextSound);
    applyUiPrefs(nextDensity, nextDesc);
    setSoundEnabled(nextSound);
  }

  return (
    <>
      <PageHeader
        eyebrow="مساحة نهلى · التحكم"
        title="الإعدادات"
        subtitle="تحكّم مباشر في أرقام التواصل والتنبيهات والرد التلقائي، وتفضيلات عرض مساحة العمل. أي تغيير هنا يُطبَّق فور الحفظ."
        actions={
          <Btn variant="primary" loading={saving} disabled={!dirty} onClick={save}>
            حفظ إعدادات الاتصال
          </Btn>
        }
      />

      <div className="grid gap-8 xl:grid-cols-[1.15fr_.85fr]">
        {/* ——— إعدادات الاتصال والتنبيهات (من الخادم) ——— */}
        <div className="space-y-8">
          <Card
            title="أرقام التواصل والتنبيهات"
            subtitle="هذه القيم تُحفظ في قاعدة البيانات وتُطبَّق على الموقع والجسر."
            icon={<DevicePhoneMobileIcon className="size-5" />}
          >
            <div className="mb-5 border border-line bg-[var(--adm-surface)] px-4 py-3.5 text-[13.5px] leading-7 text-ink-soft">
              <b className="text-ink">رقم واتساب أزرار الموقع (تلقائي):</b>{" "}
              {wa.data?.state === "connected" && wa.data.phone ? (
                <>
                  <b dir="ltr" className="text-[#e36a7e]">+{String(wa.data.phone).replace(/\D+/g, "")}</b> — مأخوذ من الجسر المرتبط حالياً، ولا يحتاج إدخالاً يدوياً.
                </>
              ) : (
                <>الجسر غير متصل الآن؛ تُستخدم آخر قيمة محفوظة <b dir="ltr">{String(form.whatsapp_number || "—")}</b> حتى إعادة الربط. الرقم يُضبط تلقائياً من صفحة «ربط واتساب».</>
              )}
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="رقم تنبيهات المالكة على واتساب" htmlFor="set-alert" hint="تصله رسالة أنيقة عند وصول زبونة جديدة: الاسم، الرسالة، الإحداثيات، ومسار الزيارة.">
                <input
                  id="set-alert"
                  dir="ltr"
                  inputMode="tel"
                  value={form.owner_alert_number ?? ""}
                  onChange={(e) => set("owner_alert_number", e.target.value)}
                  className={inputCls + " text-left"}
                  placeholder="963967211672"
                />
              </Field>
            </div>
            <div className="mt-5">
              <Field label="رسالة واتساب الجاهزة" htmlFor="set-prefill" hint="تُفتح جاهزة عند الانتقال من المحادثة. استخدمي {ref} ليُدرج رقم الاستشارة.">
                <textarea
                  id="set-prefill"
                  rows={2}
                  value={form.whatsapp_prefill}
                  onChange={(e) => set("whatsapp_prefill", e.target.value)}
                  className={inputCls}
                />
              </Field>
            </div>
            <div className="mt-5 flex items-center justify-between gap-4 border-t border-line pt-4">
              <div className="min-w-0">
                <p className="font-semibold">الرد التلقائي من المساعدة</p>
                <p className="text-[13px] leading-6 text-ink-soft">عند الإيقاف لا يرد المساعد تلقائياً وتصلكِ المحادثات لتردي بنفسكِ.</p>
              </div>
              <Switch checked={form.auto_reply_enabled} onChange={(v) => set("auto_reply_enabled", v)} label="الرد التلقائي" />
            </div>
          </Card>

          <Card
            title="إعدادات المحادثة والمساعد"
            subtitle="قيم مختصرة؛ التفاصيل الكاملة (الشخصية والقواعد) في صفحة المساعد."
            icon={<ShieldCheckIcon className="size-5" />}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="النموذج" htmlFor="set-model" hint="مثل subq-savant-latest">
                <input id="set-model" dir="ltr" value={form.model} onChange={(e) => set("model", e.target.value)} className={inputCls + " text-left"} />
              </Field>
              <Field label={`الحرارة: ${form.temperature.toFixed(1)}`} htmlFor="set-temp" hint="SubQ Savant يثبّت الحرارة على 1 تلقائياً.">
                <input id="set-temp" type="range" min={0} max={1.5} step={0.1} value={form.temperature} onChange={(e) => set("temperature", Number(e.target.value))} className="h-11 w-full accent-[#c84458]" />
              </Field>
              <Field label="أقصى طول للرد (حرف)" htmlFor="set-max" hint="من 150 إلى 1500.">
                <input id="set-max" type="number" min={150} max={1500} dir="ltr" value={form.max_reply_chars} onChange={(e) => set("max_reply_chars", Number(e.target.value))} className={inputCls + " text-left"} />
              </Field>
              <Field label="اقتراح واتساب بعد (رسائل)" htmlFor="set-handoff" hint="عدد رسائل الزائرة قبل أن يُقترح التواصل مع الشيخة.">
                <input id="set-handoff" type="number" min={1} max={30} dir="ltr" value={form.handoff_after_messages} onChange={(e) => set("handoff_after_messages", Number(e.target.value))} className={inputCls + " text-left"} />
              </Field>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <p className="text-[13px] leading-6 text-ink-soft">
                لتعديل الشخصية والنبرة والقواعد وأسلوب أمينة: افتحي صفحة «المساعد».
              </p>
              <Link href="/admin/assistant" className="adm-btn adm-btn--secondary adm-btn--sm">فتح صفحة المساعد</Link>
            </div>
          </Card>

          <div className="sticky -bottom-6 z-20 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-[var(--adm-bg)] py-3 lg:-bottom-10 lg:pb-6">
            <span className="text-[13px] text-ink-soft">{dirty ? "لديكِ تعديلات غير محفوظة على إعدادات الاتصال" : "إعدادات الاتصال محفوظة"}</span>
            <div className="flex gap-2">
              {dirty && (
                <Btn onClick={() => setForm({ ...data!, owner_alert_number: data?.owner_alert_number ?? "" })}>تراجع</Btn>
              )}
              <Btn variant="primary" loading={saving} disabled={!dirty} onClick={save}>
                <ArrowPathIcon className="size-4" />حفظ
              </Btn>
            </div>
          </div>
        </div>

        {/* ——— تفضيلات العرض المحلية ——— */}
        <div className="space-y-8">
          <Card
            title="تفضيلات العرض"
            subtitle="تُحفظ في هذا المتصفح فقط، وتُطبَّق على لوحة الإدارة كلها فوراً."
            icon={<PaintBrushIcon className="size-5" />}
          >
            <div className="divide-y divide-line">
              <div className="flex items-center justify-between gap-4 py-4">
                <div className="min-w-0">
                  <p className="font-semibold">كثافة العرض</p>
                  <p className="text-[13px] leading-6 text-ink-soft">«مضغوط» يصغّر المسافات ويُظهر بيانات أكثر في الشاشة.</p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    onClick={() => saveUi("comfortable")}
                    aria-pressed={density === "comfortable"}
                    className={`min-h-11 border px-3 text-[13px] font-semibold ${density === "comfortable" ? "border-[var(--adm-accent)] bg-[var(--adm-accent)] text-white" : "border-line text-ink-soft hover:border-ink"}`}
                  >
                    مريحة
                  </button>
                  <button
                    type="button"
                    onClick={() => saveUi("compact")}
                    aria-pressed={density === "compact"}
                    className={`min-h-11 border px-3 text-[13px] font-semibold ${density === "compact" ? "border-[var(--adm-accent)] bg-[var(--adm-accent)] text-white" : "border-line text-ink-soft hover:border-ink"}`}
                  >
                    مضغوطة
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between gap-4 py-4">
                <div className="min-w-0">
                  <p className="font-semibold">أوصاف الصفحات في السيدبار</p>
                  <p className="text-[13px] leading-6 text-ink-soft">سطر صغير تحت اسم كل صفحة يوضح وظيفتها.</p>
                </div>
                <Switch checked={showDesc} onChange={(v) => saveUi(density, v)} label="أوصاف الصفحات في السيدبار" />
              </div>
              <div className="flex items-center justify-between gap-4 py-4">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-semibold"><SpeakerWaveIcon className="size-4" aria-hidden="true" />نغمة تنبيه الزوار</p>
                  <p className="text-[13px] leading-6 text-ink-soft">نغمة قصيرة هادئة عند دخول زائر جديد والتبويب مفتوح.</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Btn size="sm" variant="ghost" onClick={chime}>تجربة</Btn>
                  <Switch checked={sound} onChange={(v) => saveUi(density, showDesc, v)} label="نغمة تنبيه الزوار" />
                </div>
              </div>
            </div>
            <p className="mt-4 flex items-start gap-2 border-t border-line pt-4 text-[12.5px] leading-6 text-ink-soft">
              <EyeIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              الثيم الحالي: هوية داكنة أحادية (أسود/أبيض + عنّابي مميز) — تُطبَّق على كل الصفحات.
            </p>
          </Card>

          <Card
            title="حالة الاتصال والتنبيهات"
            subtitle="ملخص سريع لما يعمل الآن."
            icon={<BellAlertIcon className="size-5" />}
          >
            <ul className="divide-y divide-line text-[14px]">
              <li className="flex items-center justify-between gap-3 py-3">
                <span>رقم واتساب الأزرار</span>
                <b dir="ltr">+{String(wa.data?.state === "connected" && wa.data.phone ? wa.data.phone : form.whatsapp_number).replace(/\D+/g, "")}</b>
              </li>
              <li className="flex items-center justify-between gap-3 py-3">
                <span>رقم تنبيهات المالكة</span>
                <b dir="ltr">+{String(form.owner_alert_number ?? "").replace(/\D+/g, "")}</b>
              </li>
              <li className="flex items-center justify-between gap-3 py-3">
                <span>الرد التلقائي</span>
                <Badge tone={form.auto_reply_enabled ? "calm" : "neutral"}>{form.auto_reply_enabled ? "مفعّل" : "متوقف"}</Badge>
              </li>
              <li className="flex items-center justify-between gap-3 py-3">
                <span>اقتراح واتساب بعد</span>
                <b>{form.handoff_after_messages} رسائل</b>
              </li>
            </ul>
            <p className="mt-4 flex gap-2 rounded-xl bg-[var(--adm-accent-wash)] px-3 py-2.5 text-[13px] leading-6 text-[#f0b3bd]">
              <Cog6ToothIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              عند وصول زبونة جديدة على واتساب، تُرسل رسالة المعلومات الأنيقة تلقائياً إلى «رقم تنبيهات المالكة» أعلاه — مع الإحداثيات إن شاركتها الزبونة ومسار زيارتها.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}
