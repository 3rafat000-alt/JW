"use client";

import { useEffect, useState } from "react";
import { CheckCircleIcon, MapPinIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { locationSharer, visitorLocation } from "@/infrastructure/container";
import type { StoredGeo } from "@/application/tracking/VisitorLocation";
import { WhatsAppIcon } from "@/presentation/site/Buttons";

const PROMPT_KEY = "jw_geo_prompt";

/**
 * عند أول زيارة: سؤال هادئ وواضح للسماح بقراءة الموقع التقريبي من المتصفح.
 * بعد السماح: تُعرض الإحداثيات ويُقترح إكمال المحادثة على واتساب (وتُرفق الإحداثيات مع الرسالة).
 */
export default function VisitorGeoPrompt({
  onSaved,
  onOpenWhatsApp,
}: {
  onSaved: (geo: StoredGeo) => void;
  onOpenWhatsApp: (geo: StoredGeo) => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<StoredGeo | null>(null);

  useEffect(() => {
    if (!locationSharer.isSupported()) return;
    const existing = visitorLocation.get();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (existing) { setSaved(existing); return; }
    let decided: string | null = null;
    try {
      decided = sessionStorage.getItem(PROMPT_KEY);
    } catch {
      /* ignore */
    }
    if (decided) return;
    const timer = setTimeout(() => setOpen(true), 2600);
    return () => clearTimeout(timer);
  }, []);

  async function allow() {
    setBusy(true);
    setError(null);
    try {
      const pos = await locationSharer.request();
      const stored = visitorLocation.save(pos);
      setSaved(stored);
      onSaved(stored);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر تحديد الموقع الآن.");
    } finally {
      setBusy(false);
    }
  }

  function dismiss() {
    try {
      sessionStorage.setItem(PROMPT_KEY, "dismissed");
    } catch {
      /* ignore */
    }
    setOpen(false);
  }

  if (!open) return null;

  const lat = saved?.lat.toFixed(5);
  const lng = saved?.lng.toFixed(5);

  return (
    <div className="fixed inset-0 z-[45] flex items-end justify-center bg-ink/35 p-3 sm:items-center sm:p-6" role="presentation">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="geo-title"
        className="relative w-full max-w-md rounded-3xl border border-line bg-paper p-5 pt-6 shadow-[var(--jw-shadow-deep)] sm:p-6"
      >
        <button
          type="button"
          onClick={dismiss}
          aria-label="إغلاق"
          className="absolute end-3 top-3 grid size-11 place-items-center rounded-full text-ink-soft hover:bg-sand"
        >
          <XMarkIcon className="size-5" />
        </button>

        {saved ? (
          <>
            <span className="grid size-12 place-items-center rounded-full bg-calm-wash text-calm">
              <CheckCircleIcon className="size-7" aria-hidden="true" />
            </span>
            <h2 id="geo-title" className="mt-3 text-[1.2rem] font-semibold text-ink">تم تحديد موقعكِ التقريبي 🤍</h2>
            <p className="mt-2 text-[15px] leading-7 text-ink-soft">
              الإحداثيات: <b dir="ltr" className="text-ink">{lat}, {lng}</b>
              {saved.accuracy ? ` (دقة ±${saved.accuracy} م)` : ""}
            </p>
            <p className="mt-1 text-[14px] leading-6 text-ink-soft">
              الموقع يُستخدم فقط لخدمتكِ بشكل أقرب، ولا يُشارك مع أحد. زر واتساب في الصفحة سيُرفق موقعكِ مع رسالتك.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => { onOpenWhatsApp(saved); setOpen(false); }}
                className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-2xl bg-calm px-5 font-semibold text-white transition-colors hover:bg-calm-deep"
              >
                <WhatsAppIcon />
                كمّلي على واتساب الآن
              </button>
              <button type="button" onClick={dismiss} className="min-h-11 rounded-xl px-4 text-[15px] font-medium text-ink-soft hover:bg-sand">
                تمام، أتصفّح أولًا
              </button>
            </div>
          </>
        ) : (
          <>
            <span className="grid size-12 place-items-center rounded-full bg-sand text-bronze-deep">
              <MapPinIcon className="size-7" aria-hidden="true" />
            </span>
            <h2 id="geo-title" className="mt-3 text-[1.2rem] font-semibold text-ink">أهلاً فيج 🤍 وين موقعكِ تقريباً؟</h2>
            <p className="mt-2 text-[15px] leading-7 text-ink-soft">
              نطلب الإحداثيات من متصفحكِ (بمتوسط الدقة) حتى نخدمكِ بشكل أقرب ونرسلها معكِ للشيخة على واتساب إن أردتِ. لا تُشارك مع أحد، ويمكنكِ الرفض ومتابعة الموقع كاملاً.
            </p>
            {error && (
              <p role="alert" className="mt-3 rounded-xl bg-danger/10 px-3 py-2 text-[14px] leading-6 text-danger">
                {error}
              </p>
            )}
            <div className="mt-4 flex flex-col gap-2 sm:flex-row-reverse">
              <button
                type="button"
                onClick={allow}
                disabled={busy}
                className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-calm px-5 font-semibold text-white transition-colors hover:bg-calm-deep disabled:opacity-60"
              >
                <MapPinIcon className="size-5" aria-hidden="true" />
                {busy ? "جارٍ تحديد الموقع…" : "السماح بتحديد موقعي"}
              </button>
              <button
                type="button"
                onClick={dismiss}
                disabled={busy}
                className="inline-flex min-h-[52px] flex-1 items-center justify-center rounded-2xl border border-line bg-white px-5 font-medium text-ink transition-colors hover:bg-sand disabled:opacity-60"
              >
                ليس الآن
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
