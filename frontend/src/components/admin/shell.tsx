"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  AcademicCapIcon, ArrowRightStartOnRectangleIcon, ArrowTopRightOnSquareIcon, ArrowTrendingUpIcon, BookOpenIcon,
  BellAlertIcon, ChatBubbleLeftRightIcon, CheckCircleIcon, EllipsisHorizontalIcon, ExclamationTriangleIcon, HomeIcon, QrCodeIcon,
  MegaphoneIcon, SparklesIcon, XMarkIcon,
} from "@heroicons/react/24/outline";
import { AdminUser, WhatsappStatus, get, post, token, MOCK } from "@/lib/admin-api";
import { ToastProvider, cx, useLoad } from "./ui";
import LiveWatcher from "./LiveWatcher";
import DateRangePicker from "./DateRangePicker";
import { DateRangeProvider } from "./date-range";
import { registerAdminSW } from "@/lib/push";

type Badges = { unread_conversations: number; pending_learning: number; pending_ads: number };
type BadgeKey = keyof Badges;
type NavItem = { href: string; label: string; short: string; icon: typeof HomeIcon; primary?: boolean; badge?: BadgeKey };

/** مجموعات التنقل: ما تفتحه المالكة يومياً أولاً، والإعدادات والتسويق بعده. */
const GROUPS: { label?: string; items: NavItem[] }[] = [
  { items: [{ href: "/admin", label: "نظرة عامة", short: "الرئيسية", icon: HomeIcon, primary: true }] },
  {
    label: "التواصل",
    items: [
      { href: "/admin/conversations", label: "المحادثات", short: "المحادثات", icon: ChatBubbleLeftRightIcon, primary: true, badge: "unread_conversations" },
      { href: "/admin/whatsapp", label: "ربط واتساب", short: "واتساب", icon: QrCodeIcon },
      { href: "/admin/notifications", label: "الإشعارات والتثبيت", short: "الإشعارات", icon: BellAlertIcon },
    ],
  },
  {
    label: "مساعدة جواهر",
    items: [
      { href: "/admin/assistant", label: "المساعد", short: "المساعد", icon: SparklesIcon, primary: true },
      { href: "/admin/learning", label: "التدريب", short: "التدريب", icon: AcademicCapIcon, primary: true, badge: "pending_learning" },
      { href: "/admin/knowledge", label: "المعرفة", short: "المعرفة", icon: BookOpenIcon, primary: true },
    ],
  },
  { label: "التسويق", items: [
    { href: "/admin/ads", label: "وكيل الحملة", short: "الحملة", icon: MegaphoneIcon, badge: "pending_ads" },
    { href: "/admin/conversions", label: "التحويلات وGoogle", short: "التحويلات", icon: ArrowTrendingUpIcon },
  ] },
];
const ALL = GROUPS.flatMap((g) => g.items);
/** الصفحات التي تتأثر بفلتر الفترة في الشريط العلوي. */
const RANGE_PAGES = ["/admin", "/admin/conversations", "/admin/conversions"];

function Count({ n, label }: { n: number; label: string }) {
  if (!n) return null;
  return (
    <span aria-label={`${n} ${label}`} className="ms-auto grid min-w-6 place-items-center rounded-full bg-bronze px-1.5 text-[12px] font-semibold leading-6 text-white">
      {n > 99 ? "99+" : n}
    </span>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const isLogin = path.startsWith("/admin/login");
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [moreFor, setMoreFor] = useState<string | null>(null);
  const more = moreFor === path;
  const setMore = (v: boolean) => setMoreFor(v ? path : null);
  const scroller = useRef<HTMLElement>(null);

  useEffect(() => {
    if (isLogin) return;
    if (!token.get()) { router.replace("/admin/login"); return; }
    get<AdminUser>("/admin/me").then(setUser).catch(() => {}).finally(() => setReady(true));
  }, [isLogin, router]);

  // عامل الخدمة: يجهّز التثبيت كتطبيق واستقبال الإشعارات.
  useEffect(() => { if (ready && !isLogin) void registerAdminSW(); }, [ready, isLogin]);

  // كل صفحة تبدأ من أعلى حاوية المحتوى (النافذة نفسها لا تتمرّر).
  useEffect(() => { scroller.current?.scrollTo({ top: 0 }); }, [path]);

  const badges = useLoad(() => (ready && !isLogin ? get<Badges>("/admin/badges") : Promise.resolve(null)), [ready, isLogin], 30000);
  const wa = useLoad(() => (ready && !isLogin ? get<WhatsappStatus>("/admin/whatsapp/status") : Promise.resolve(null)), [ready, isLogin], 60000);

  async function logout() {
    try { await post("/admin/logout"); } catch { /* نخرج في كل الأحوال */ }
    token.clear(); router.replace("/admin/login");
  }

  const active = (h: string) => (h === "/admin" ? path === "/admin" : path.startsWith(h));
  const current = ALL.find((n) => active(n.href));
  const count = (k?: BadgeKey) => (k && badges.data ? badges.data[k] : 0);
  const BADGE_LABEL: Record<BadgeKey, string> = { unread_conversations: "غير مقروءة", pending_learning: "بانتظار موافقتك", pending_ads: "اقتراحات بانتظار قبولك" };

  if (isLogin) return <ToastProvider><div className="min-h-dvh text-[16px] leading-7">{children}</div></ToastProvider>;
  if (!ready) return <div className="grid min-h-dvh place-items-center text-ink-soft" role="status">جارٍ التحميل…</div>;

  const waOk = wa.data?.state === "connected";

  return (
    <ToastProvider>
      <DateRangeProvider>
      <LiveWatcher />
      <div className="h-dvh overflow-hidden text-[16px] leading-7 lg:grid lg:grid-cols-[17rem_1fr] lg:grid-rows-1">
        <a href="#admin-content" className="sr-only focus:not-sr-only focus:absolute focus:start-3 focus:top-3 focus:z-[80] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
          تخطّي إلى المحتوى
        </a>

        {/* الشريط الجانبي: ثابت بارتفاع الشاشة، لا يتحرك مع المحتوى */}
        <aside className="hidden h-dvh min-h-0 flex-col border-e border-line bg-sand/60 lg:flex">
          <div className="shrink-0 px-6 pb-4 pt-7">
            <p className="text-xl font-bold text-ink">جواهر آل بندر</p>
            <p className="text-[13px] text-ink-soft">لوحة التحكم{MOCK && " · وضع تجريبي"}</p>
          </div>
          <nav className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 [scrollbar-width:thin]" aria-label="التنقل الرئيسي">
            {GROUPS.map((g, i) => (
              <div key={i} className={cx(i > 0 && "mt-5")}>
                {g.label && <p className="mb-1.5 px-3 text-[13px] font-semibold text-ink-soft">{g.label}</p>}
                <ul className="space-y-1">
                  {g.items.map((n) => (
                    <li key={n.href}>
                      <Link href={n.href} aria-current={active(n.href) ? "page" : undefined}
                        className={cx("flex min-h-[3.25rem] items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition-colors",
                          active(n.href) ? "bg-white text-ink shadow-sm ring-1 ring-line" : "text-ink-soft hover:bg-white/60 hover:text-ink")}>
                        <n.icon className={cx("size-5 shrink-0", active(n.href) && "text-bronze")} />
                        {n.label}
                        {n.badge && <Count n={count(n.badge)} label={BADGE_LABEL[n.badge]} />}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
          <div className="shrink-0 border-t border-line p-4">
            <p className="truncate px-2 text-sm font-medium">{user?.name ?? "—"}</p>
            <button onClick={logout} className="mt-1 flex min-h-12 w-full items-center gap-2 rounded-xl px-3 text-sm text-ink-soft transition-colors hover:bg-white/60 hover:text-ink">
              <ArrowRightStartOnRectangleIcon className="size-5" />تسجيل الخروج
            </button>
          </div>
        </aside>

        <div className="flex h-full min-h-0 min-w-0 flex-col">
          {/* الشريط العلوي: أين أنتِ + حالة واتساب + الموقع */}
          <header className="flex h-16 shrink-0 items-center gap-3 border-b border-line bg-paper px-4 sm:px-8 lg:px-10">
            <p className="min-w-0 flex-1 truncate text-[15px] text-ink-soft">
              <span className="lg:hidden font-semibold text-ink">جواهر آل بندر</span>
              <span className="hidden lg:inline">لوحة التحكم</span>
              {current && <span className="hidden lg:inline"> / <span className="font-medium text-ink">{current.label}</span></span>}
            </p>
            {RANGE_PAGES.includes(path) && <DateRangePicker />}
            {wa.data && (
              <Link href="/admin/whatsapp"
                className={cx("flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-[14px] font-medium transition-colors",
                  waOk ? "border-calm/30 bg-calm-wash text-calm-deep hover:bg-calm-wash/70" : "border-bronze/40 bg-sand text-bronze-deep hover:bg-sand-deep")}>
                {waOk ? <CheckCircleIcon className="size-5" /> : <ExclamationTriangleIcon className="size-5" />}
                {waOk ? "واتساب متصل" : "واتساب غير متصل"}
              </Link>
            )}
            <a href="/" target="_blank" rel="noreferrer" className="hidden min-h-11 items-center gap-1.5 rounded-xl px-3 text-[14px] font-medium text-ink-soft transition-colors hover:bg-sand hover:text-ink sm:flex">
              فتح الموقع<ArrowTopRightOnSquareIcon className="size-4" />
            </a>
          </header>

          {/* المحتوى: الوحيد الذي يتمرّر */}
          <main id="admin-content" ref={scroller} tabIndex={-1}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-6 [scrollbar-color:var(--color-sand-deep)_transparent] [scrollbar-width:thin] focus:outline-none sm:px-8 lg:px-10 lg:pb-10 lg:pt-8">
            <div>{children}</div>
          </main>

          {/* شريط سفلي — جوال (داخل التدفق فلا يغطي المحتوى) */}
          <nav className="grid shrink-0 grid-cols-6 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="التنقل">
            {ALL.filter((n) => n.primary).map((n) => (
              <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined}
                className={cx("relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium", active(n.href) ? "text-calm" : "text-ink-soft")}>
                <n.icon className="size-6" />{n.short}
                {n.badge && count(n.badge) > 0 && <span aria-label={`${count(n.badge)} ${BADGE_LABEL[n.badge]}`} className="absolute end-[22%] top-2 size-2.5 rounded-full bg-bronze ring-2 ring-paper" />}
              </Link>
            ))}
            <button onClick={() => setMore(true)} className="flex min-h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-ink-soft">
              <EllipsisHorizontalIcon className="size-6" />المزيد
            </button>
          </nav>
        </div>

        {more && (
          <div className="fixed inset-0 z-50 bg-ink/40 lg:hidden" onClick={() => setMore(false)}>
            <div className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-paper p-5 pb-8" onClick={(e) => e.stopPropagation()}>
              <div className="mb-3 flex items-center justify-between">
                <p className="font-semibold">المزيد</p>
                <button onClick={() => setMore(false)} aria-label="إغلاق" className="grid size-11 place-items-center rounded-lg hover:bg-sand"><XMarkIcon className="size-5" /></button>
              </div>
              {ALL.filter((n) => !n.primary).map((n) => (
                <Link key={n.href} href={n.href} className="flex min-h-14 items-center gap-3 rounded-xl px-3 hover:bg-sand"><n.icon className="size-6 text-bronze" />{n.label}</Link>
              ))}
              <a href="/" target="_blank" rel="noreferrer" className="flex min-h-14 items-center gap-3 rounded-xl px-3 hover:bg-sand"><ArrowTopRightOnSquareIcon className="size-6 text-bronze" />فتح الموقع</a>
              <button onClick={logout} className="flex min-h-14 w-full items-center gap-3 rounded-xl px-3 text-danger hover:bg-sand"><ArrowRightStartOnRectangleIcon className="size-6" />تسجيل الخروج</button>
            </div>
          </div>
        )}
      </div>
      </DateRangeProvider>
    </ToastProvider>
  );
}
