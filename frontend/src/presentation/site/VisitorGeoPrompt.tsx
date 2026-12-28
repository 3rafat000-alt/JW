"use client";

import { useEffect, useState } from "react";
import { CheckCircleIcon, MapPinIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { attributionTracker, locationSharer, visitorLocation, visitorProfile } from "@/infrastructure/container";
import type { StoredGeo } from "@/application/tracking/VisitorLocation";
import { NATIONALITY_SUGGESTIONS } from "@/application/tracking/VisitorProfile";
import { WhatsAppIcon } from "@/presentation/site/Buttons";
import { useSite } from "@/presentation/site/SiteProvider";

const PROMPT_KEY = "jw_geo_prompt";

/**
 * عند أول زيارة: سؤال هادئ بلطف للسماح بقراءة الموقع التقريبي من المتصفح،
 * مع اختيارين اختياريين (الجنسية والجنس) يبقيان في متصفح الزائرة فقط.
 * لا تُكتب هذه المعلومات داخل رسالة واتساب ولا تُشارك مع أي جهة.
 */
export default function VisitorGeoPrompt({
  onOpenWhatsApp,
}: {
  onOpenWhatsApp: (geo: StoredGeo | null) => void;
}) {
  const { waConnected } = useSite();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<StoredGeo | null>(null);
  const [firstName, setFirstName] = useState("");
  const [nationality, setNationality] = useState("");
  const [gender, setGender] = useState("");

  function trackProfile(first: string, nat: string, gen: string) {
    attributionTracker.track("geolocation", {
      target: "profile",
      ...(first.trim() ? { first_name: first.trim() } : {}),
      ...(nat.trim() ? { nationality: nat.trim() } : {}),
      ...(gen ? { gender: gen } : {}),
    });
  }

  function persistProfile(nextFirst = firstName, nextNat = nationality, nextGen = gender, track = true) {
    const before = visitorProfile.get();
    const after = visitorProfile.save({ firstName: nextFirst, nationality: nextNat, gender: nextGen });
    if (
      track &&
      (before?.firstName !== after.firstName || before?.nationality !== after.nationality || before?.gender !== after.gender)
    ) {
      trackProfile(after.firstName ?? "", after.nationality ?? "", after.gender ?? "");
    }
  }

  useEffect(() => {
    const profile = visitorProfile.get();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (profile?.firstName) setFirstName(profile.firstName);
    if (profile?.nationality) setNationality(profile.nationality);
    if (profile?.gender) setGender(profile.gender);

    if (!locationSharer.isSupported()) return;
    const existing = visitorLocation.get();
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
      persistProfile(firstName, nationality, gender, false);
      const extra = {
        ...(firstName.trim() ? { first_name: firstName.trim() } : {}),
        ...(nationality.trim() ? { nationality: nationality.trim() } : {}),
        ...(gender ? { gender } : {}),
      };
      const pos = await locationSharer.request(extra);
      const stored = visitorLocation.save(pos);
      setSaved(stored);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر تحديد الموقع الآن.");
    } finally {
      setBusy(false);
    }
  }

  function dismiss() {
    persistProfile();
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
    <div className="fixed inset-0 z-[45] flex items-end justify-center bg-black/35 p-3 sm:items-center sm:p-6" role="presentation">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="geo-title"
        className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto border border-line bg-paper p-5 pt-6 sm:p-6"
      >
        <button
          type="button"
          onClick={dismiss}
          aria-label="إغلاق"
          className="absolute end-3 top-3 grid size-11 place-items-center text-ink-soft hover:bg-sand"
        >
          <XMarkIcon className="size-5" />
        </button>

        {saved ? (
          <>
            <span className="grid size-12 place-items-center border border-line bg-white text-[#E50046]">
              <CheckCircleIcon className="size-7" aria-hidden="true" />
            </span>
            <h2 id="geo-title" className="mt-3 text-[1.2rem] font-semibold text-ink">
              شكراً لثقتكِ{firstName.trim() ? ` يا ${firstName.trim()}` : ""}
            </h2>
            <p className="mt-2 text-[15px] leading-7 text-ink-soft">
              وصلني موقعكِ التقريبي فقط: <b dir="ltr" className="text-ink">{lat}, {lng}</b>
              {saved.accuracy ? ` (دقة ±${saved.accuracy} م)` : ""}
            </p>
            <p className="mt-1 text-[14px] leading-7 text-ink-soft">
              يبقى هذا بيننا للخدمة فقط — لا يُكتب داخل رسالتكِ على واتساب، ولا يُشارك مع أي جهة. وتقدرين تكمّلين براحتكِ.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                disabled={!waConnected}
                onClick={() => { onOpenWhatsApp(saved); setOpen(false); }}
                className="inline-flex min-h-[var(--jw-control-h)] items-center justify-center gap-2 bg-[#E50046] px-5 font-semibold text-white transition-colors hover:bg-[#C4003C] disabled:cursor-not-allowed disabled:opacity-55"
              >
                <WhatsAppIcon />
                {waConnected ? "كمّلي على واتساب الآن" : "واتساب غير متاح مؤقتاً"}
              </button>
              <button type="button" onClick={dismiss} className="min-h-11 px-4 text-[15px] font-medium text-ink-soft hover:bg-sand">
                تمام، أتصفّح أولًا
              </button>
            </div>
          </>
        ) : (
          <>
            <span className="grid size-12 place-items-center border border-line bg-white text-[#E50046]">
              <MapPinIcon className="size-7" aria-hidden="true" />
            </span>
            <h2 id="geo-title" className="mt-3 text-[1.2rem] font-semibold text-ink">قبل ما نبدأ… شيء بسيط يقرّبنا منكِ</h2>
            <p className="mt-2 text-[15px] leading-7 text-ink-soft">
              لو تحبين، سمّحي للمتصفح يعرف <b className="text-ink">مدينتكِ التقريبية فقط</b> — حتى نكون أقرب لكِ ونستقبلكِ كما يليق بكِ. وإذا ارتحتِ، اختاري جنسيتكِ وجنسكِ؛ كلها اختيارية وما أحد يجبركِ على شيء.
            </p>
            <p className="mt-2 text-[14px] leading-7 text-ink-muted">
              وهذه اللمسة تبقى بيننا: ما تُكتب في رسالتكِ على واتساب، وما تُشارك مع أي جهة — ولو ما حبّيتِ تشاركينها، تكمّلين عادي جداً وبالراحة.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="jw-first-name" className="mb-1.5 block text-[13px] font-semibold text-ink">
                  الاسم الأول <span className="font-normal text-ink-muted">(اختياري)</span>
                </label>
                <input
                  id="jw-first-name"
                  type="text"
                  maxLength={40}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  onBlur={() => persistProfile()}
                  placeholder="مثال: نورة"
                  className="adm-input"
                  autoComplete="given-name"
                />
              </div>
              <div>
                <label htmlFor="jw-nationality" className="mb-1.5 block text-[13px] font-semibold text-ink">
                  الجنسية <span className="font-normal text-ink-muted">(اختياري)</span>
                </label>
                <input
                  id="jw-nationality"
                  type="text"
                  list="jw-nationalities"
                  maxLength={60}
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  onBlur={() => persistProfile()}
                  placeholder="مثال: كويتية"
                  className="adm-input"
                  autoComplete="country-name"
                />
                <datalist id="jw-nationalities">
                  {NATIONALITY_SUGGESTIONS.map((n) => (
                    <option key={n} value={n} />
                  ))}
                </datalist>
              </div>
              <div>
                <label htmlFor="jw-gender" className="mb-1.5 block text-[13px] font-semibold text-ink">
                  الجنس <span className="font-normal text-ink-muted">(اختياري)</span>
                </label>
                <select
                  id="jw-gender"
                  value={gender}
                  onChange={(e) => {
                    setGender(e.target.value);
                    persistProfile(firstName, nationality, e.target.value);
                  }}
                  className="adm-input"
                >
                  <option value="">أفضّل عدم الذكر</option>
                  <option value="female">أنثى</option>
                  <option value="male">ذكر</option>
                </select>
              </div>
            </div>

            {error && (
              <p role="alert" className="mt-3 border-s-2 border-[#E50046] bg-[#FFF1F4] px-3 py-2 text-[14px] leading-6 text-[#C4003C]">
                {error}
              </p>
            )}
            <div className="mt-4 flex flex-col gap-2 sm:flex-row-reverse">
              <button
                type="button"
                onClick={allow}
                disabled={busy}
                className="inline-flex min-h-[var(--jw-control-h)] flex-1 items-center justify-center gap-2 bg-[#E50046] px-5 font-semibold text-white transition-colors hover:bg-[#C4003C] disabled:opacity-60"
              >
                <MapPinIcon className="size-5" aria-hidden="true" />
                {busy ? "جارٍ تحديد الموقع…" : "السماح بالموقع"}
              </button>
              <button
                type="button"
                onClick={dismiss}
                disabled={busy}
                className="inline-flex min-h-[var(--jw-control-h)] flex-1 items-center justify-center border border-line bg-transparent px-5 font-medium text-ink transition-colors hover:bg-sand disabled:opacity-60"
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
