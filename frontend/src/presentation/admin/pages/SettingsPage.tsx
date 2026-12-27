"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowPathIcon, ArrowUpTrayIcon, BellAlertIcon, Cog6ToothIcon, DevicePhoneMobileIcon, EyeIcon, MicrophoneIcon,
  PaintBrushIcon, ShieldCheckIcon, SpeakerWaveIcon, TrashIcon,
} from "@heroicons/react/24/outline";
import type { AssistantSettings, VoiceOverview, WhatsappStatus } from "@/domain/admin/types";
import { fmtDate } from "@/domain/admin/labels";
import { API_URL, del, get, post, put } from "@/infrastructure/admin/AdminHttpClient";
import { adminSession } from "@/infrastructure/admin/AdminSessionStore";
import { useResource } from "@/application/admin/useResource";
import { chime, setSoundEnabled, soundEnabled } from "@/lib/chime";
import {
  Badge, Btn, Card, ErrorState, Field, LoadingBlock, PageHeader, Switch, TemperaturePicker, inputCls, useToast,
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
  const voice = useResource(() => get<VoiceOverview>("/admin/voice"), [], 30000);
  const [form, setForm] = useState<AssistantSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [consentBy, setConsentBy] = useState("");
  const [voiceBusy, setVoiceBusy] = useState<string | null>(null);
  const [voiceMsg, setVoiceMsg] = useState<string | null>(null);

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

  /* ——— الهوية الصوتية (خادم) ——— */
  async function voiceUpdate(key: string, body: Record<string, unknown>, ok: string) {
    setVoiceBusy(key);
    setVoiceMsg(null);
    try {
      await post("/admin/voice", body);
      toast("ok", ok);
      voice.reload();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "تعذّر تنفيذ الطلب";
      setVoiceMsg(msg);
      toast("err", msg);
    } finally {
      setVoiceBusy(null);
    }
  }

  async function uploadRecording(file: File) {
    setVoiceBusy("upload");
    setVoiceMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`${API_URL}/admin/voice/recordings`, {
        method: "POST",
        headers: { Accept: "application/json", ...(adminSession.get() ? { Authorization: `Bearer ${adminSession.get()}` } : {}) },
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message ?? `تعذّر رفع التسجيل (${res.status})`);
      toast("ok", "رُفع التسجيل الصوتي وحُفظ بشكل خاص");
      voice.reload();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "تعذّر رفع التسجيل";
      setVoiceMsg(msg);
      toast("err", msg);
    } finally {
      setVoiceBusy(null);
    }
  }

  async function deleteRecording(id: number) {
    setVoiceBusy(`del-${id}`);
    try {
      await del(`/admin/voice/recordings/${id}`);
      toast("ok", "حُذف التسجيل");
      voice.reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّر الحذف");
    } finally {
      setVoiceBusy(null);
    }
  }

  async function revokeVoice() {
    setVoiceBusy("revoke");
    try {
      await post("/admin/voice/revoke");
      toast("ok", "أُلغيت الموافقة وأُوقف الصوت");
      voice.reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّر الإلغاء");
    } finally {
      setVoiceBusy(null);
    }
  }

  async function testVoice() {
    setVoiceBusy("test");
    try {
      const r = await post<{ base64: string; mime: string }>("/admin/voice/test");
      const audio = new Audio(`data:${r.mime};base64,${r.base64}`);
      await audio.play();
      toast("ok", "تُشغّل عيّنة الصوت");
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّر توليد العيّنة");
    } finally {
      setVoiceBusy(null);
    }
  }

  const v = voice.data;
  const VOICE_STATUS: Record<string, string> = {
    not_configured: "غير مهيّأ",
    disabled: "متوقف",
    pending_human_approval: "بانتظار اعتماد العيّنة",
    revoked: "أُلغيت الموافقة",
  };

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
                  <b dir="ltr" className="text-[#BE123C]">+{String(wa.data.phone).replace(/\D+/g, "")}</b> — مأخوذ من الجسر المرتبط حالياً، ولا يحتاج إدخالاً يدوياً.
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
              <Field label="درجة الإبداع في الرد" htmlFor="set-temp">
                <TemperaturePicker value={form.temperature} onChange={(v) => set("temperature", v)} />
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
            title="الهوية الصوتية على واتساب"
            subtitle="تفعيل/إيقاف الصوت، موافقة صاحبة الصوت، ورفع التسجيلات — كل شيء خاص ولا يُنشر أي صوت إلا بعد موافقة واعتماد."
            icon={<MicrophoneIcon className="size-5" />}
            actions={v ? <Badge tone={v.enabled ? "success" : "neutral"}>{v.enabled ? "مفعّل" : (VOICE_STATUS[v.status] ?? v.status)}</Badge> : null}
          >
            {!v ? (
              <LoadingBlock label="جارٍ قراءة حالة الصوت…" />
            ) : (
              <>
                <ul className="divide-y divide-line text-[13.5px]">
                  <li className="flex items-center justify-between gap-3 py-2.5">
                    <span className="text-ink-soft">مزوّد الصوت</span>
                    <span className="flex items-center gap-2 font-semibold">
                      {v.provider}
                      <Badge tone={v.provider_configured ? "success" : "warning"}>{v.provider_configured ? "مهيّأ" : "غير مهيّأ"}</Badge>
                    </span>
                  </li>
                  <li className="flex items-center justify-between gap-3 py-2.5">
                    <span className="text-ink-soft">معرّف الصوت (Voice ID)</span>
                    <b dir="ltr">{v.voice_id || "—"}</b>
                  </li>
                  <li className="flex items-center justify-between gap-3 py-2.5">
                    <span className="text-ink-soft">موافقة صاحبة الصوت</span>
                    <span className="font-semibold">{v.consent_at ? `نعم · ${fmtDate(v.consent_at)} · ${v.consent_by || "—"}` : "غير مسجّلة"}</span>
                  </li>
                  <li className="flex items-center justify-between gap-3 py-2.5">
                    <span className="text-ink-soft">التسجيلات الصوتية</span>
                    <b className="tabular-nums">{v.recordings.length}</b>
                  </li>
                  <li className="flex items-center justify-between gap-3 py-2.5">
                    <span className="text-ink-soft">جسر واتساب الصوتي (استقبال صوت ← نص وإرسال صوت)</span>
                    <Badge tone={v.whatsapp_audio_bridge ? "success" : "warning"}>{v.whatsapp_audio_bridge ? "جاهز" : "يحتاج تفعيل الجسر"}</Badge>
                  </li>
                </ul>

                <div className="mt-4 border-t border-line pt-4">
                  <p className="mb-2 text-[13.5px] font-semibold">الموافقة الصريحة على استنساخ الصوت</p>
                  <div className="flex flex-wrap items-end gap-2">
                    <div className="min-w-[12rem] flex-1">
                      <label htmlFor="consent-by" className="mb-1 block text-[12px] text-ink-soft">اسم صاحبة الصوت الموافِقة</label>
                      <input id="consent-by" value={consentBy} onChange={(e) => setConsentBy(e.target.value)} placeholder={v.consent_by || "مثال: نهلى آل شامان"} className={inputCls} />
                    </div>
                    <Btn
                      size="sm"
                      variant={v.consent_at ? "secondary" : "primary"}
                      loading={voiceBusy === "consent"}
                      onClick={() => voiceUpdate("consent", { consent: !v.consent_at, consent_by: consentBy || v.consent_by || "صاحبة الصوت", enabled: false }, v.consent_at ? "أُلغيت الموافقة وأُوقف الصوت" : "سُجّلت الموافقة الصريحة")}
                    >
                      {v.consent_at ? "سحب الموافقة" : "تسجيل الموافقة"}
                    </Btn>
                  </div>
                  <p className="mt-2 text-[12px] leading-6 text-ink-soft">
                    بالموافقة تُسمح التسجيلات باستنساخ صوت صاحبة الصوت لتوليد كلام الوكيلة على واتساب فقط. لا يُنسب الكلام المُولَّد للشيخة كأنه تسجيل حيّ، ويمكن سحب الموافقة في أي وقت.
                  </p>
                </div>

                <div className="mt-5 border-t border-line pt-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[13.5px] font-semibold">التسجيلات الصوتية (خاصة)</p>
                    <label className={voiceBusy === "upload" ? "adm-btn adm-btn--secondary adm-btn--sm cursor-wait opacity-60" : "adm-btn adm-btn--secondary adm-btn--sm cursor-pointer"}>
                      <ArrowUpTrayIcon className="size-4" />
                      {voiceBusy === "upload" ? "جارٍ الرفع…" : "رفع تسجيل صوتي"}
                      <input
                        type="file"
                        accept="audio/*,.mp3,.m4a,.wav,.ogg,.webm,.aac"
                        className="sr-only"
                        disabled={voiceBusy === "upload"}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void uploadRecording(f);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                  {v.recordings.length === 0 ? (
                    <p className="text-[13px] text-ink-soft">ما فيه تسجيلات بعد — ارفعي ملفاً صوتياً واحداً على الأقل (mp3, m4a, wav, ogg, webm, aac؛ حتى 25MB).</p>
                  ) : (
                    <ul className="divide-y divide-line">
                      {v.recordings.map((rec) => (
                        <li key={rec.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-[13px]">
                          <span className="min-w-0 flex-1 truncate font-medium" dir="auto">{rec.original_name || `تسجيل #${rec.id}`}</span>
                          <span className="text-ink-soft" dir="ltr">{Math.max(1, Math.round(rec.size / 1024))} KB</span>
                          <span className="text-[12px] text-ink-soft">{rec.created_at ? fmtDate(rec.created_at) : ""}</span>
                          <button
                            type="button"
                            onClick={() => deleteRecording(rec.id)}
                            disabled={voiceBusy === `del-${rec.id}`}
                            className="grid size-11 place-items-center border border-line text-ink-soft hover:border-[var(--adm-accent)] hover:text-[var(--adm-accent-soft)] disabled:opacity-40"
                            aria-label={`حذف ${rec.original_name || rec.id}`}
                          >
                            <TrashIcon className="size-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {voiceMsg && (
                  <p role="alert" className="mt-3 border-s-2 border-[var(--adm-accent)] bg-[var(--adm-accent-wash)] px-3 py-2 text-[13px] leading-6 text-[#BE123C]">
                    {voiceMsg}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                  <Btn
                    variant="primary"
                    size="sm"
                    loading={voiceBusy === "toggle"}
                    onClick={() => voiceUpdate("toggle", { enabled: !v.enabled }, v.enabled ? "أُوقف الصوت" : "فُعّل الصوت")}
                  >
                    {v.enabled ? "إيقاف الصوت" : "تفعيل الصوت"}
                  </Btn>
                  <Btn variant="secondary" size="sm" loading={voiceBusy === "test"} onClick={testVoice}>
                    <SpeakerWaveIcon className="size-4" />توليد عيّنة وتجربتها
                  </Btn>
                  <Btn variant="danger" size="sm" loading={voiceBusy === "revoke"} onClick={revokeVoice}>
                    إلغاء الموافقة وإيقاف الصوت
                  </Btn>
                </div>
                <p className="mt-3 text-[12px] leading-6 text-ink-soft">
                  ملاحظة: تشغيل الصوت فعليًا على واتساب (تحويل الصوت الوارد إلى نص، وإرسال رد صوتي) يحتاج ربط مزوّد الصوت بمفتاح API ومعرّف صوت في بيئة الخادم ثم اعتماد عيّنات بشريًا؛ التفعيل هنا يحفظ قرارك في الإدارة.
                </p>
              </>
            )}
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
                <Badge tone={form.auto_reply_enabled ? "success" : "neutral"}>{form.auto_reply_enabled ? "مفعّل" : "متوقف"}</Badge>
              </li>
              <li className="flex items-center justify-between gap-3 py-3">
                <span>اقتراح واتساب بعد</span>
                <b>{form.handoff_after_messages} رسائل</b>
              </li>
            </ul>
            <p className="mt-4 flex gap-2 rounded-xl bg-[var(--adm-accent-wash)] px-3 py-2.5 text-[13px] leading-6 text-[#BE123C]">
              <Cog6ToothIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              عند وصول زبونة جديدة على واتساب، تُرسل رسالة المعلومات الأنيقة تلقائياً إلى «رقم تنبيهات المالكة» أعلاه — مع الإحداثيات إن شاركتها الزبونة ومسار زيارتها.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}
