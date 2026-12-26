"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { EyeIcon, EyeSlashIcon, LockClosedIcon, ShieldCheckIcon, SparklesIcon } from "@heroicons/react/24/outline";
import type { AdminUser } from "@/domain/admin/types";
import { post } from "@/infrastructure/admin/AdminHttpClient";
import { adminSession } from "@/infrastructure/admin/AdminSessionStore";
import { Btn, Field, inputCls } from "@/presentation/admin/primitives";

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
    <div className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-10">
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 start-1/2 h-[30rem] w-[30rem] -translate-x-1/2 rounded-full bg-[#e9dcc6]/80 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-44 end-[-6rem] h-[26rem] w-[26rem] rounded-full bg-calm-wash blur-3xl" />

      <div className="adm-rise relative grid w-full max-w-4xl overflow-hidden rounded-[2rem] border border-line bg-paper shadow-[var(--adm-shadow-lg)] md:grid-cols-[1.05fr_1fr]">
        {/* لوحة الهوية */}
        <section className="adm-sidebar relative hidden flex-col justify-between p-9 md:flex">
          <div className="relative">
            <span className="adm-monogram !size-16 !text-[2rem]">ج</span>
            <h1 className="mt-6 text-[2rem] font-bold leading-[1.35] text-[#fbf7f0]">مساحة جواهر</h1>
            <p className="mt-2 max-w-xs text-[15px] leading-8 text-[#efe7d9]/75">
              مكانك الخاص لإدارة المجلس: المحادثات، واتساب، المعرفة، والإعلانات — كل شيء في مكان واحد هادئ ومرتّب.
            </p>
          </div>
          <ul className="relative mt-10 space-y-3 text-[14px] text-[#efe7d9]/85">
            <li className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-white/10"><SparklesIcon className="size-5 text-[#d3b282]" /></span>أمينة تردّ على الزائرات وتتعلّم من محادثاتك</li>
            <li className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-white/10"><ShieldCheckIcon className="size-5 text-[#d3b282]" /></span>جلسة واتساب محفوظة ومحمية بنسخ احتياطي</li>
            <li className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-white/10"><LockClosedIcon className="size-5 text-[#d3b282]" /></span>مساحة خاصة لا تظهر للزائرات</li>
          </ul>
        </section>

        {/* نموذج الدخول */}
        <form onSubmit={submit} className="flex flex-col justify-center p-7 sm:p-9">
          <span className="adm-monogram mx-auto mb-4 !size-16 !text-[2rem] md:hidden">ج</span>
          <h2 className="text-center text-[1.5rem] font-bold text-ink md:text-start">أهلاً بعودتكِ 🤍</h2>
          <p className="mb-7 mt-1.5 text-center text-[14.5px] leading-7 text-ink-soft md:text-start">أدخلي كلمة المرور للدخول إلى لوحة إدارة مجلس جواهر الخاص.</p>

          <div className="space-y-4">
            <Field label="كلمة المرور" htmlFor="pw">
              <div className="relative">
                <LockClosedIcon className="pointer-events-none absolute start-3.5 top-1/2 size-5 -translate-y-1/2 text-bronze" aria-hidden="true" />
                <input
                  id="pw"
                  type={show ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  autoFocus
                  dir="ltr"
                  className={inputCls + " min-h-[3.1rem] pe-12 ps-11 text-left"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  aria-label={show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  className="absolute end-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-xl text-ink-soft hover:bg-sand"
                >
                  {show ? <EyeSlashIcon className="size-5" /> : <EyeIcon className="size-5" />}
                </button>
              </div>
            </Field>
            {err && (
              <p role="alert" className="rounded-xl bg-[#f7e3df] px-3.5 py-2.5 text-[13.5px] leading-6 text-danger">
                {err}
              </p>
            )}
            <Btn type="submit" variant="primary" loading={busy} className="w-full !min-h-[3.1rem] !text-[1rem]">
              دخول إلى المساحة
            </Btn>
            <p className="text-center text-[12px] leading-6 text-ink-soft">هذه المساحة خاصة بإدارة المجلس ولا تظهر للزائرات.</p>
          </div>
        </form>
      </div>
    </div>
  );
}
