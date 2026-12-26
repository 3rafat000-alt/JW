"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AcademicCapIcon, ArrowRightStartOnRectangleIcon, ArrowTopRightOnSquareIcon, ArrowTrendingUpIcon, Bars3Icon,
  BellAlertIcon, BookOpenIcon, ChatBubbleLeftRightIcon, CheckCircleIcon, ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon, ExclamationTriangleIcon, HomeIcon, MagnifyingGlassIcon, MapPinIcon, MegaphoneIcon,
  QrCodeIcon, SparklesIcon, XMarkIcon,
} from "@heroicons/react/24/outline";
import type { AdminUser, Badges, WhatsappStatus } from "@/domain/admin/types";
import { MOCK, get, post } from "@/infrastructure/admin/AdminHttpClient";
import { adminSession } from "@/infrastructure/admin/AdminSessionStore";
import { useResource } from "@/application/admin/useResource";
import { ConfirmDialog, ToastProvider, cx } from "@/presentation/admin/primitives";
import LiveWatcher from "@/presentation/admin/LiveWatcher";
import DateRangePicker from "@/presentation/admin/DateRangePicker";
import { DateRangeProvider } from "@/presentation/admin/date-range";
import { registerAdminSW } from "@/lib/push";
import { useLive } from "@/lib/live-store";

type BadgeKey = keyof Badges;
type NavItem = {
  href: string; label: string; short: string; icon: typeof HomeIcon;
  description: string; primary?: boolean; badge?: BadgeKey;
};
type NavGroup = { id: string; label: string; items: NavItem[] };

/** مجموعات التنقل: ما تفتحه المالكة يومياً أولاً، والإعدادات والتسويق بعده. */
const GROUPS: NavGroup[] = [
  {
    id: "follow",
    label: "المتابعة",
    items: [
      { href: "/admin", label: "نظرة عامة", short: "الرئيسية", icon: HomeIcon, description: "المؤشرات، مسار التحويل، والمصادر", primary: true },
      { href: "/admin/visitors", label: "الزيارات والمواقع", short: "الزيارات", icon: MapPinIcon, description: "الزوار الآن وإحداثيات من شارك موقعها" },
      { href: "/admin/conversations", label: "المحادثات", short: "المحادثات", icon: ChatBubbleLeftRightIcon, description: "كل محادثات الموقع وواتساب", primary: true, badge: "unread_conversations" },
      { href: "/admin/conversions", label: "التحويلات وGoogle", short: "التحويلات", icon: ArrowTrendingUpIcon, description: "سجل الإحالات، الورقة، وGoogle Ads" },
    ],
  },
  {
    id: "whatsapp",
    label: "واتساب",
    items: [
      { href: "/admin/whatsapp", label: "ربط واتساب", short: "واتساب", icon: QrCodeIcon, description: "رمز QR، حالة الجلسة، والتشخيص", primary: true },
      { href: "/admin/notifications", label: "الإشعارات والتثبيت", short: "الإشعارات", icon: BellAlertIcon, description: "تنبيهات الجوال والصوت" },
    ],
  },
  {
    id: "assistant",
    label: "المساعدة والشيخة",
    items: [
      { href: "/admin/assistant", label: "المساعد", short: "المساعد", icon: SparklesIcon, description: "الشخصية، النبرة، والقواعد", primary: true },
      { href: "/admin/learning", label: "التدريب", short: "التدريب", icon: AcademicCapIcon, description: "ما تعلّمه من المحادثات", primary: true, badge: "pending_learning" },
      { href: "/admin/knowledge", label: "المعرفة", short: "المعرفة", icon: BookOpenIcon, description: "الخدمات والأسئلة والسياسات", primary: true },
    ],
  },
  {
    id: "marketing",
    label: "التسويق",
    items: [
      { href: "/admin/ads", label: "وكيل الإعلانات", short: "الإعلانات", icon: MegaphoneIcon, description: "تقرير الحملة والاقتراحات", badge: "pending_ads" },
    ],
  },
];

const ALL = GROUPS.flatMap((g) => g.items);
/** الصفحات التي تتأثر بفلتر الفترة في الشريط العلوي. */
const RANGE_PAGES = ["/admin", "/admin/conversations", "/admin/conversions"];
const BADGE_LABEL: Record<BadgeKey, string> = {
  unread_conversations: "غير مقروءة",
  pending_learning: "بانتظار موافقتك",
  pending_ads: "اقتراحات بانتظار قبولك",
};

function Count({ n, label, collapsed }: { n: number; label: string; collapsed?: boolean }) {
  if (!n) return null;
  if (collapsed) return <span aria-hidden="true" className="absolute end-1.5 top-1.5 size-2.5 rounded-full bg-bronze ring-2 ring-white" />;
  return (
    <span aria-label={`${n} ${label}`} className="ms-auto grid min-w-6 place-items-center rounded-full bg-bronze px-1.5 text-[12px] font-semibold leading-6 text-white">
      {n > 99 ? "99+" : n}
    </span>
  );
}

function NavList({
  path, count, collapsed = false, onNavigate,
}: {
  path: string; count: (k?: BadgeKey) => number; collapsed?: boolean; onNavigate?: () => void;
}) {
  const active = (h: string) => (h === "/admin" ? path === "/admin" : path.startsWith(h));
  return (
    <>
      {GROUPS.map((g, i) => (
        <div key={g.id} className={cx(i > 0 && (collapsed ? "mt-4 border-t border-line/70 pt-4" : "mt-5"))}>
          {!collapsed && <p className="mb-1.5 px-3 text-[12px] font-semibold tracking-wide text-ink-soft">{g.label}</p>}
          <ul className="space-y-1">
            {g.items.map((n) => {
              const on = active(n.href);
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    onClick={onNavigate}
                    title={collapsed ? n.label : undefined}
                    aria-current={on ? "page" : undefined}
                    className={cx(
                      "relative flex items-center gap-3 rounded-xl transition-colors",
                      collapsed ? "min-h-[3rem] justify-center px-2" : "min-h-[3.25rem] px-3",
                      on ? "bg-white text-ink shadow-sm ring-1 ring-line" : "text-ink-soft hover:bg-white/60 hover:text-ink",
                    )}
                  >
                    {on && <span aria-hidden="true" className="absolute inset-y-2 start-0 w-1 rounded-full bg-bronze" />}
                    <n.icon className={cx("size-5 shrink-0", on && "text-bronze")} />
                    {!collapsed && (
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-medium leading-tight">{n.label}</span>
                        <span className="mt-0.5 block truncate text-[12px] leading-tight text-ink-soft/85">{n.description}</span>
                      </span>
                    )}
                    {n.badge && <Count n={count(n.badge)} label={BADGE_LABEL[n.badge]} collapsed={collapsed} />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </>
  );
}

function Brand({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className={cx("flex items-center gap-3", collapsed && "justify-center")}>
      <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-2xl bg-ink text-[1.3rem] font-bold text-paper">ج</span>
      {!collapsed && (
        <span className="min-w-0">
          <span className="block text-[1.05rem] font-bold leading-tight text-ink">جواهر آل بندر</span>
          <span className="block text-[12px] leading-tight text-ink-soft">لوحة التحكم{MOCK && " · وضع تجريبي"}</span>
        </span>
      )}
    </div>
  );
}

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (open) setQuery("");
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  const q = query.trim().toLowerCase();
  const matches = ALL.filter((n) => !q || `${n.label} ${n.short} ${n.description}`.toLowerCase().includes(q));

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center bg-ink/45 p-4 pt-[10vh]" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label="بحث سريع في صفحات اللوحة" className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-paper shadow-[var(--jw-shadow-deep)]">
        <div className="flex items-center gap-2 border-b border-line px-4">
          <MagnifyingGlassIcon className="size-5 shrink-0 text-ink-soft" aria-hidden="true" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحثي عن صفحة… (محادثات، واتساب، معرفة، تحويلات)"
            aria-label="بحث في صفحات اللوحة"
            className="min-h-14 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-soft"
          />
          <button type="button" onClick={onClose} aria-label="إغلاق البحث" className="grid size-10 shrink-0 place-items-center rounded-lg text-ink-soft hover:bg-sand">
            <XMarkIcon className="size-5" />
          </button>
        </div>
        <ul className="max-h-[60vh] overflow-y-auto p-2">
          {matches.length === 0 && <li className="px-3 py-8 text-center text-[15px] text-ink-soft">لا توجد صفحة بهذا الاسم.</li>}
          {matches.map((n) => (
            <li key={n.href}>
              <Link href={n.href} onClick={onClose} className="flex min-h-14 items-center gap-3 rounded-xl px-3 hover:bg-sand">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-sand text-bronze-deep"><n.icon className="size-5" /></span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-medium leading-tight text-ink">{n.label}</span>
                  <span className="block truncate text-[12px] leading-tight text-ink-soft">{n.description}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const isLogin = path.startsWith("/admin/login");
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const live = useLive();

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCollapsed(localStorage.getItem("jw_admin_sidebar") === "collapsed");
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (isLogin) return;
    if (!adminSession.get()) {
      router.replace("/admin/login");
      return;
    }
    get<AdminUser>("/admin/me").then(setUser).catch(() => {}).finally(() => setReady(true));
  }, [isLogin, router]);

  // عامل الخدمة: يجهّز التثبيت كتطبيق واستقبال الإشعارات.
  useEffect(() => {
    if (ready && !isLogin) void registerAdminSW();
  }, [ready, isLogin]);

  // إغلاق ورقة الجوال وبحث الصفحات بمفتاح Escape.
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  // اختصار Ctrl/⌘ + K لفتح البحث السريع بين الصفحات.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDrawerOpen(false);
    setPaletteOpen(false);
  }, [path]);

  const badges = useResource(() => (ready && !isLogin ? get<Badges>("/admin/badges") : Promise.resolve(null)), [ready, isLogin], 30000);
  const wa = useResource(() => (ready && !isLogin ? get<WhatsappStatus>("/admin/whatsapp/status") : Promise.resolve(null)), [ready, isLogin], 30000);

  async function logout() {
    try {
      await post("/admin/logout");
    } catch {
      /* نخرج في كل الأحوال */
    }
    adminSession.clear();
    setConfirmLogout(false);
    router.replace("/admin/login");
  }

  function toggleCollapsed() {
    setCollapsed((v) => {
      const next = !v;
      try {
        localStorage.setItem("jw_admin_sidebar", next ? "collapsed" : "expanded");
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  const active = (h: string) => (h === "/admin" ? path === "/admin" : path.startsWith(h));
  const current = ALL.find((n) => active(n.href));
  const currentGroup = GROUPS.find((g) => g.items.some((n) => active(n.href)));
  const count = (k?: BadgeKey) => (k && badges.data ? badges.data[k] : 0);
  const waOk = wa.data?.state === "connected";

  if (isLogin) return <ToastProvider><div className="min-h-dvh text-[16px] leading-7">{children}</div></ToastProvider>;
  if (!ready) {
    return (
      <div className="grid min-h-dvh place-items-center text-ink-soft" role="status">
        جارٍ التحميل…
      </div>
    );
  }

  return (
    <ToastProvider>
      <DateRangeProvider>
        <LiveWatcher />
        <div className={cx("h-dvh overflow-hidden text-[16px] leading-7 lg:grid lg:grid-rows-1", collapsed ? "lg:grid-cols-[5.75rem_1fr]" : "lg:grid-cols-[18rem_1fr]")}>
          <a
            href="#admin-content"
            className="sr-only focus:not-sr-only focus:absolute focus:start-3 focus:top-3 focus:z-[90] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
          >
            تخطّي إلى المحتوى
          </a>

          {/* الشريط الجانبي: ثابت بارتفاع الشاشة، لا يتحرك مع المحتوى */}
          <aside className="hidden h-dvh min-h-0 flex-col border-e border-line bg-sand/60 lg:flex">
            <div className={cx("shrink-0 pb-4 pt-6", collapsed ? "px-3" : "px-6")}>
              <Brand collapsed={collapsed} />
            </div>
            <nav className={cx("min-h-0 flex-1 overflow-y-auto pb-4 [scrollbar-width:thin]", collapsed ? "px-2" : "px-4")} aria-label="التنقل الرئيسي">
              <NavList path={path} count={count} collapsed={collapsed} />
            </nav>
            <div className={cx("shrink-0 border-t border-line p-3", collapsed && "px-2")}>
              {!collapsed && (
                <div className="mb-2 flex items-center gap-2.5 rounded-xl bg-white/70 px-3 py-2.5">
                  <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-calm-wash text-sm font-semibold text-calm-deep">
                    {(user?.name ?? "م").slice(0, 1)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-medium leading-tight">{user?.name ?? "—"}</span>
                    <span className="block truncate text-[12px] leading-tight text-ink-soft">{user?.email ?? ""}</span>
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={() => setConfirmLogout(true)}
                title="تسجيل الخروج"
                className={cx(
                  "flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-[14px] text-ink-soft transition-colors hover:bg-white/60 hover:text-ink",
                  collapsed && "justify-center px-1",
                )}
              >
                <ArrowRightStartOnRectangleIcon className="size-5 shrink-0" />
                {!collapsed && "تسجيل الخروج"}
              </button>
              <button
                type="button"
                onClick={toggleCollapsed}
                aria-label={collapsed ? "توسيع الشريط الجانبي" : "تصغير الشريط الجانبي"}
                className="mt-1 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-3 text-[13px] text-ink-soft transition-colors hover:bg-white/60 hover:text-ink"
              >
                {collapsed ? <ChevronDoubleRightIcon className="size-5" /> : <><ChevronDoubleLeftIcon className="size-5" />تصغير القائمة</>}
              </button>
            </div>
          </aside>

          <div className="flex h-full min-h-0 min-w-0 flex-col">
            {/* الشريط العلوي: أين أنتِ + حالة واتساب + الزوار + البحث */}
            <header className="flex h-16 shrink-0 items-center gap-2 border-b border-line bg-paper px-3 sm:gap-3 sm:px-6 lg:px-8">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="فتح القائمة"
                aria-haspopup="dialog"
                aria-expanded={drawerOpen}
                className="grid size-11 shrink-0 place-items-center rounded-xl text-ink hover:bg-sand lg:hidden"
              >
                <Bars3Icon className="size-6" />
              </button>

              <p className="min-w-0 flex-1 truncate text-[15px] text-ink-soft">
                <span className="font-semibold text-ink lg:hidden">{current?.label ?? "لوحة التحكم"}</span>
                <span className="hidden items-center gap-1.5 lg:flex">
                  <span>لوحة التحكم</span>
                  {currentGroup && <><span aria-hidden="true">/</span><span>{currentGroup.label}</span></>}
                  {current && <><span aria-hidden="true">/</span><span className="font-medium text-ink">{current.label}</span></>}
                </span>
              </p>

              {RANGE_PAGES.includes(path) && <div className="hidden sm:block"><DateRangePicker /></div>}

              <Link
                href="/admin/visitors"
                className={cx(
                  "hidden min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors sm:flex",
                  live && live.online > 0 ? "border-calm/30 bg-calm-wash text-calm-deep hover:bg-calm-wash/70" : "border-line bg-sand/60 text-ink-soft hover:bg-sand",
                )}
                title="الزوار على الموقع الآن"
              >
                <span className={cx("size-2 rounded-full", live && live.online > 0 ? "bg-calm" : "bg-ink-soft/40")} aria-hidden="true" />
                <span className="tabular-nums">{live?.online ?? 0}</span>
                <span>الآن</span>
              </Link>

              {wa.data && (
                <Link
                  href="/admin/whatsapp"
                  title={!waOk && wa.data.last_disconnect ? `آخر انقطاع: ${wa.data.last_disconnect.reason || wa.data.last_disconnect.code}` : "حالة جسر واتساب"}
                  className={cx(
                    "flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors sm:px-3.5 sm:text-[14px]",
                    waOk ? "border-calm/30 bg-calm-wash text-calm-deep hover:bg-calm-wash/70" : "border-[#c9a27d] bg-[#f7efe4] text-bronze-deep hover:bg-[#f1e4d3]",
                  )}
                >
                  {waOk ? <CheckCircleIcon className="size-5 shrink-0" /> : <ExclamationTriangleIcon className="size-5 shrink-0" />}
                  <span className="hidden sm:inline">{waOk ? "واتساب متصل" : "واتساب غير متصل"}</span>
                </Link>
              )}

              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                aria-label="بحث سريع في صفحات اللوحة"
                className="hidden min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-3 text-[13px] text-ink-soft transition-colors hover:bg-sand md:flex"
              >
                <MagnifyingGlassIcon className="size-4" />
                بحث سريع
                <kbd className="rounded-md bg-sand px-1.5 py-0.5 text-[11px] font-medium text-ink-soft" dir="ltr">Ctrl K</kbd>
              </button>

              <a href="/" target="_blank" rel="noreferrer" className="hidden min-h-11 items-center gap-1.5 rounded-xl px-2.5 text-[14px] font-medium text-ink-soft transition-colors hover:bg-sand hover:text-ink xl:flex">
                فتح الموقع<ArrowTopRightOnSquareIcon className="size-4" />
              </a>
            </header>

            {/* المحتوى: الوحيد الذي يتمرّر */}
            <main
              id="admin-content"
              tabIndex={-1}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-6 [scrollbar-color:var(--color-sand-deep)_transparent] [scrollbar-width:thin] focus:outline-none sm:px-6 lg:px-8 lg:pb-10 lg:pt-8"
            >
              <div>{children}</div>
            </main>

            {/* شريط سفلي — جوال (داخل التدفق فلا يغطي المحتوى) */}
            <nav className="grid shrink-0 grid-cols-6 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="التنقل السريع">
              {ALL.filter((n) => n.primary).map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active(n.href) ? "page" : undefined}
                  className={cx("relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium", active(n.href) ? "text-calm" : "text-ink-soft")}
                >
                  <n.icon className="size-6" />
                  {n.short}
                  {n.badge && count(n.badge) > 0 && (
                    <span aria-label={`${count(n.badge)} ${BADGE_LABEL[n.badge]}`} className="absolute end-[22%] top-2 size-2.5 rounded-full bg-bronze ring-2 ring-paper" />
                  )}
                </Link>
              ))}
            </nav>
          </div>

          {/* درج القائمة على الجوال والتابلت */}
          {drawerOpen && (
            <div className="fixed inset-0 z-[60] bg-ink/45 lg:hidden" onClick={() => setDrawerOpen(false)}>
              <aside
                role="dialog"
                aria-modal="true"
                aria-label="قائمة التنقل"
                className="absolute inset-y-0 start-0 flex w-[19rem] max-w-[86vw] flex-col bg-sand p-4 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <Brand />
                  <button type="button" onClick={() => setDrawerOpen(false)} aria-label="إغلاق القائمة" className="grid size-11 shrink-0 place-items-center rounded-xl text-ink hover:bg-white/60">
                    <XMarkIcon className="size-6" />
                  </button>
                </div>
                <nav className="min-h-0 flex-1 overflow-y-auto pb-3" aria-label="التنقل الرئيسي">
                  <NavList path={path} count={count} onNavigate={() => setDrawerOpen(false)} />
                </nav>
                <div className="shrink-0 border-t border-line pt-3">
                  <p className="mb-2 px-2 text-[14px] font-medium">{user?.name ?? "—"}</p>
                  <a href="/" target="_blank" rel="noreferrer" className="flex min-h-12 items-center gap-2 rounded-xl px-3 text-[14px] text-ink-soft hover:bg-white/60 hover:text-ink">
                    <ArrowTopRightOnSquareIcon className="size-5" />فتح الموقع
                  </a>
                  <button type="button" onClick={() => setConfirmLogout(true)} className="flex min-h-12 w-full items-center gap-2 rounded-xl px-3 text-[14px] text-danger hover:bg-white/60">
                    <ArrowRightStartOnRectangleIcon className="size-5" />تسجيل الخروج
                  </button>
                </div>
              </aside>
            </div>
          )}

          <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
          <ConfirmDialog
            open={confirmLogout}
            onClose={() => setConfirmLogout(false)}
            onConfirm={logout}
            title="تسجيل الخروج"
            confirmLabel="خروج"
            danger
          >
            هل تريدين تسجيل الخروج من لوحة التحكم؟ محادثاتك وإعداداتك تبقى محفوظة.
          </ConfirmDialog>
        </div>
      </DateRangeProvider>
    </ToastProvider>
  );
}
