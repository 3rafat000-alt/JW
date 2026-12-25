"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LockClosedIcon } from "@heroicons/react/24/outline";
import type { AdminUser } from "@/domain/admin/types";
import { post } from "@/infrastructure/admin/AdminHttpClient";
import { adminSession } from "@/infrastructure/admin/AdminSessionStore";
import { Btn, Field, inputCls } from "@/presentation/admin/primitives";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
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
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-ivory px-4">
      <div aria-hidden="true" className="pointer-events-none absolute -top-32 start-1/2 h-[24rem] w-[24rem] -translate-x-1/2 rounded-full bg-calm-wash/70 blur-3xl" />
      <form onSubmit={submit} className="relative w-full max-w-sm rounded-3xl border border-line bg-paper p-7 shadow-[var(--jw-shadow-lift)]">
        <span className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-calm-wash text-calm-deep">
          <LockClosedIcon className="size-7" aria-hidden="true" />
        </span>
        <h1 className="text-center text-[1.35rem] font-semibold text-ink">أهلاً بعودتكِ</h1>
        <p className="mb-6 mt-1 text-center text-[15px] text-ink-soft">مساحة العمل الخاصة بإدارة موقع جواهر آل بندر</p>
        <div className="space-y-4">
          <Field label="كلمة المرور" htmlFor="pw">
            <input
              id="pw"
              type="password"
              required
              autoComplete="current-password"
              autoFocus
              dir="ltr"
              className={inputCls + " text-left"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          {err && (
            <p role="alert" className="rounded-xl bg-[#f6e6e2] px-3 py-2 text-[14px] leading-6 text-danger">
              {err}
            </p>
          )}
          <Btn type="submit" variant="primary" loading={busy} className="w-full">
            دخول
          </Btn>
        </div>
      </form>
    </div>
  );
}
