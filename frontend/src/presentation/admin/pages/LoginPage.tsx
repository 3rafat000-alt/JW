"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { EyeIcon, EyeSlashIcon, LockClosedIcon } from "@heroicons/react/24/outline";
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
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-ivory px-4 py-10">
      <div aria-hidden="true" className="pointer-events-none absolute -top-32 start-1/2 h-[26rem] w-[26rem] -translate-x-1/2 rounded-full bg-calm-wash/80 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 end-0 h-[22rem] w-[22rem] rounded-full bg-sand/80 blur-3xl" />
      <form onSubmit={submit} className="relative w-full max-w-sm rounded-3xl border border-line bg-paper p-7 shadow-[var(--jw-shadow-lift)]">
        <span className="mx-auto mb-4 grid size-16 place-items-center rounded-2xl bg-ink text-[1.7rem] font-bold text-paper">ج</span>
        <h1 className="text-center text-[1.4rem] font-semibold text-ink">أهلاً بعودتكِ</h1>
        <p className="mb-6 mt-1 text-center text-[15px] leading-7 text-ink-soft">مساحة جواهر — لوحة إدارة موقع جواهر آل بندر</p>
        <div className="space-y-4">
          <Field label="كلمة المرور" htmlFor="pw">
            <div className="relative">
              <LockClosedIcon className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
              <input
                id="pw"
                type={show ? "text" : "password"}
                required
                autoComplete="current-password"
                autoFocus
                dir="ltr"
                className={inputCls + " pe-12 ps-10 text-left"}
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
            <p role="alert" className="rounded-xl bg-[#f6e6e2] px-3 py-2 text-[14px] leading-6 text-danger">
              {err}
            </p>
          )}
          <Btn type="submit" variant="primary" loading={busy} className="w-full">
            دخول
          </Btn>
          <p className="text-center text-[12px] leading-6 text-ink-soft">هذه المساحة خاصة بإدارة المجلس ولا تظهر للزائرات.</p>
        </div>
      </form>
    </div>
  );
}
