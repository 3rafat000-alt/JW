"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { EyeIcon, EyeSlashIcon, LockClosedIcon } from "@heroicons/react/24/outline";
import type { AdminUser } from "@/domain/admin/types";
import { post } from "@/infrastructure/admin/AdminHttpClient";
import { adminSession } from "@/infrastructure/admin/AdminSessionStore";
import { Btn, Field, inputCls } from "@/presentation/admin/primitives";

const POINTS = [
  "أمينة تردّ على الزائرات وتتعلّم من محادثاتك",
  "جلسة واتساب محفوظة ومحمية بنسخ احتياطي",
  "مساحة خاصة لا تظهر للزائرات",
];

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const r = await post<{ token: string; user: AdminUser }>("/admin/login", { password });
      adminSession.set(r.token);
      router.replace("/admin");
    } catch (x) {
      setErr(x instanceof Error ? x.message : "تعذّر تسجيل الدخول");
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="adm-rise relative grid w-full max-w-4xl border border-ink bg-white md:grid-cols-[1.02fr_1fr]">
        {/* لوحة الهوية — أسود صريح */}
        <section className="flex flex-col justify-between bg-[#0a0a0a] p-8 text-white md:p-10">
          <div>
            <span className="adm-monogram">ن</span>
            <p className="mt-7 text-[0.72rem] font-bold tracking-[0.08em] text-[#cf97a2]">مجلس نهلى الخاص</p>
            <h1 className="mt-2 text-[2.15rem] font-bold leading-[1.3] tracking-tight">مساحة نهلى</h1>
            <p className="mt-3 max-w-xs text-[14.5px] leading-8 text-white/65">
              مكان العمل الخاص لإدارة المجلس: المحادثات، واتساب، المعرفة، والإعلانات — بهدوء وترتيب.
            </p>
          </div>
          <ul className="mt-10 space-y-3 text-[13.5px] text-white/80">
            {POINTS.map((p) => (
              <li key={p} className="flex items-start gap-3">
                <span aria-hidden="true" className="mt-2.5 block size-1.5 shrink-0 bg-[#E11D48]" />
                <span className="leading-7">{p}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* نموذج الدخول */}
        <form onSubmit={submit} className="flex flex-col justify-center p-7 sm:p-9">
          <p className="mb-2 text-[0.72rem] font-bold tracking-[0.06em] text-[#FB7185]">دخول خاص</p>
          <h2 className="text-[1.55rem] font-bold leading-tight text-ink">أهلاً بعودتكِ 🤍</h2>
          <p className="mb-7 mt-2 text-[14px] leading-7 text-ink-soft">أدخلي كلمة المرور للدخول إلى لوحة إدارة مجلس نهلى الخاص.</p>

          <div className="space-y-4">
            <Field label="كلمة المرور" htmlFor="pw">
              <div className="relative">
                <LockClosedIcon className="pointer-events-none absolute start-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
                <input
                  id="pw"
                  type={show ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  autoFocus
                  dir="ltr"
                  className={inputCls + " !min-h-[3rem] pe-12 ps-11 text-left"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  aria-label={show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  className="absolute end-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center text-ink-soft hover:bg-sand"
                >
                  {show ? <EyeSlashIcon className="size-5" /> : <EyeIcon className="size-5" />}
                </button>
              </div>
            </Field>
            {err && (
              <p role="alert" className="border-s-2 border-[#E11D48] bg-[rgba(225,29,72,0.12)] px-3.5 py-2.5 text-[13.5px] leading-6 text-[#fda4af]">
                {err}
              </p>
            )}
            <Btn type="submit" variant="primary" loading={busy} className="w-full !min-h-[3rem] !text-[0.98rem]">
              دخول إلى المساحة
            </Btn>
            <p className="text-center text-[12px] leading-6 text-ink-soft">هذه المساحة خاصة بإدارة المجلس ولا تظهر للزائرات.</p>
          </div>
        </form>
      </div>
    </div>
  );
}
