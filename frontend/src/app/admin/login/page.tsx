"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LockClosedIcon } from "@heroicons/react/24/outline";
import { AdminUser, post, token } from "@/lib/admin-api";
import { Btn, Field, inputCls } from "@/components/admin/ui";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      const r = await post<{ token: string; user: AdminUser }>("/admin/login", { password });
      token.set(r.token); router.replace("/admin");
    } catch (x) { setErr(x instanceof Error ? x.message : "تعذّر تسجيل الدخول"); setBusy(false); }
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-sand/50 px-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl border border-line bg-paper p-7 shadow-sm">
        <span className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-sand text-bronze"><LockClosedIcon className="size-6" /></span>
        <h1 className="text-center text-xl font-semibold">أهلاً بعودتكِ</h1>
        <p className="mb-6 mt-1 text-center text-[15px] text-ink-soft">مساحة العمل الخاصة بإدارة الموقع</p>
        <div className="space-y-4">
          <Field label="كلمة المرور" htmlFor="pw">
            <input id="pw" type="password" required autoComplete="current-password" autoFocus dir="ltr" className={inputCls + " text-left"} value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {err && <p role="alert" className="rounded-lg bg-[#f6e6e2] px-3 py-2 text-sm text-danger">{err}</p>}
          <Btn type="submit" variant="primary" loading={busy} className="w-full">دخول</Btn>
        </div>
      </form>
    </div>
  );
}
