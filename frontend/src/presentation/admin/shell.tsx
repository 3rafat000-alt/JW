"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AcademicCapIcon, ArrowRightStartOnRectangleIcon, ArrowTopRightOnSquareIcon, ArrowTrendingUpIcon,
  Bars3Icon, BellAlertIcon, BookOpenIcon, ChatBubbleLeftRightIcon,
  CheckCircleIcon, ChevronDoubleLeftIcon, ChevronDoubleRightIcon, Cog6ToothIcon, CpuChipIcon, DocumentTextIcon, ExclamationTriangleIcon,
  GlobeAltIcon, HomeIcon, MagnifyingGlassIcon, MapPinIcon, MegaphoneIcon, PauseIcon, PlayIcon, QrCodeIcon, QuestionMarkCircleIcon,
  SparklesIcon, Squares2X2Icon, XMarkIcon,
} from "@heroicons/react/24/outline";
import type { AdminUser, Badges, WhatsappStatus } from "@/domain/admin/types";
import { MOCK, get, post } from "@/infrastructure/admin/AdminHttpClient";
import { adminSession } from "@/infrastructure/admin/AdminSessionStore";
import { useResource } from "@/application/admin/useResource";
import { ConfirmDialog, ToastProvider, cx } from "@/presentation/admin/primitives";
import LiveWatcher from "@/presentation/admin/LiveWatcher";
import { WhatsappLiveStrip } from "@/presentation/admin/WhatsappGuard";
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
      { href: "/admin", label: "نظرة عامة", short: "الرئيسية", icon: HomeIcon, description: "المؤشرات ومسار التحويل", primary: true },
      { href: "/admin/visitors", label: "الزيارات والمواقع", short: "الزيارات", icon: MapPinIcon, description: "الزوار الآن وإحداثياتهم" },
      { href: "/admin/conversations", label: "المحادثات", short: "المحادثات", icon: ChatBubbleLeftRightIcon, description: "الموقع وواتساب", primary: true, badge: "unread_conversations" },
      { href: "/admin/conversions", label: "التحويلات وGoogle", short: "التحويلات", icon: ArrowTrendingUpIcon, description: "الإحالات والورقة والإعلانات" },
    ],
  },
  {
    id: "whatsapp",
    label: "واتساب",
    items: [
      { href: "/admin/whatsapp", label: "ربط واتساب", short: "واتساب", icon: QrCodeIcon, description: "الرمز والجلسة والتشخيص", primary: true },
    ],
  },
  {
    id: "site",
    label: "الموقع والمحتوى",
    items: [
      { href: "/admin/site", label: "نظرة عامة على الموقع", short: "الموقع", icon: GlobeAltIcon, description: "كل نصوص الموقع من مكان واحد" },
      { href: "/admin/site/home", label: "الصفحة الرئيسية", short: "الرئيسية", icon: HomeIcon, description: "الواجهة والقصة والأقسام والختام" },
      { href: "/admin/site/services", label: "الأقسام والخدمات", short: "الأقسام", icon: Squares2X2Icon, description: "الفهرس والتصنيفات وأبواب الخدمات" },
      { href: "/admin/site/faqs", label: "الأسئلة الشائعة", short: "الأسئلة", icon: QuestionMarkCircleIcon, description: "الأسئلة والأجوبة وتجهيز الرسالة" },
      { href: "/admin/site/countries", label: "صفحات الدول", short: "الدول", icon: MapPinIcon, description: "الكويت وقطر والإمارات" },
      { href: "/admin/site/legal", label: "الخصوصية والعبارات", short: "الخصوصية", icon: DocumentTextIcon, description: "صفحة الخصوصية والأزرار المشتركة" },
    ],
  },
  {
    id: "assistant",
    label: "المساعدة والشيخة",
    items: [
      { href: "/admin/agent", label: "ذكاء الوكيلة", short: "الذكاء", icon: CpuChipIcon, description: "تحليل الاستقبال والتعلّم" },
      { href: "/admin/assistant", label: "المساعد", short: "المساعد", icon: SparklesIcon, description: "الشخصية والنبرة والقواعد", primary: true },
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
  {
    id: "settings",
    label: "الإعدادات",
    items: [
      { href: "/admin/settings", label: "الإعدادات", short: "الإعدادات", icon: Cog6ToothIcon, description: "الاتصال والتنبيهات والعرض" },
      { href: "/admin/notifications", label: "الإشعارات والتثبيت", short: "الإشعارات", icon: BellAlertIcon, description: "تنبيهات الجوال والصوت" },
    ],
  },
];

const ALL = GROUPS.flatMap((g) => g.items);
/** الصفحات التي تتأثر بفلتر الفترة في الشريط العلوي. */
const RANGE_PAGES = ["/admin", "/admin/conversations", "/admin/conversions", "/admin/agent", "/admin/learning"];
const BADGE_LABEL: Record<BadgeKey, string> = {
  unread_conversations: "غير مقروءة",
  pending_learning: "بانتظار موافقتك",
  pending_ads: "اقتراحات بانتظار قبولك",
};

const isActive = (path: string, href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));

function NavCount({ n, label, collapsed }: { n: number; label: string; collapsed?: boolean }) {
  if (!n) return null;
  if (collapsed) return <span aria-hidden="true" className="absolute end-1.5 top-1.5 size-2.5 rounded-full bg-[#E50046] ring-2 ring-paper" />;
  return (
    <span aria-label={`${n} ${label}`} className="adm-count">
      {n > 99 ? "99+" : n}
    </span>
  );
}

function NavList({
  path, count, collapsed = false, onNavigate,
}: {
  path: string; count: (k?: BadgeKey) => number; collapsed?: boolean; onNavigate?: () => void;
}) {
  return (
    <>
      {GROUPS.map((g) => (
        <div key={g.id} className="adm-navgroup">
          {!collapsed && <p className="adm-navgroup__label">{g.label}</p>}
          <ul className="space-y-1">
            {g.items.map((n) => {
              const on = isActive(path, n.href);
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    onClick={onNavigate}
                    title={collapsed ? n.label : undefined}
                    aria-current={on ? "page" : undefined}
                    className={cx("adm-navlink", collapsed && "adm-navlink--collapsed")}
                  >
                    <n.icon className="adm-navlink__icon" aria-hidden="true" />
                    {!collapsed && (
                      <span className="min-w-0 flex-1">
                        <span className="adm-navlink__title">{n.label}</span>
                        <span className="adm-navlink__desc">{n.description}</span>
                      </span>
                    )}
                    {n.badge && <NavCount n={count(n.badge)} label={BADGE_LABEL[n.badge]} collapsed={collapsed} />}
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
      <span className="adm-monogram" aria-hidden="true">ج</span>
      {!collapsed && (
        <span className="min-w-0">
          <span className="block text-[1.06rem] font-bold leading-tight text-[var(--adm-text)]">نهلى آل شامان</span>
          <span className="mt-0.5 block text-[11.5px] leading-tight text-[var(--adm-muted)]">مساحة نهلى · لوحة التحكم{MOCK && " · تجريبي"}</span>
        </span>
      )}
    </div>
  );
}

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (open) { setQuery(""); setActive(0); }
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
  const safeIndex = Math.min(active, Math.max(0, matches.length - 1));

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-black/70 p-4 pt-[9vh] backdrop-blur-[3px]" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label="بحث سريع في صفحات اللوحة" className="adm-rise w-full max-w-lg overflow-hidden rounded-3xl border border-line bg-paper shadow-[var(--adm-shadow-lg)]">
        <div className="flex items-center gap-2.5 border-b border-line px-4">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sand text-bronze-deep"><MagnifyingGlassIcon className="size-5" aria-hidden="true" /></span>
          <input
            autoFocus
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => Math.min(matches.length - 1, i + 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
              if (e.key === "Enter" && matches[safeIndex]) window.location.assign(matches[safeIndex].href);
            }}
            placeholder="ابحثي عن صفحة… (محادثات، واتساب، معرفة، تحويلات)"
            aria-label="بحث في صفحات اللوحة"
            className="min-h-[3.5rem] flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-soft"
          />
          <button type="button" onClick={onClose} aria-label="إغلاق البحث" className="grid size-10 shrink-0 place-items-center rounded-xl text-ink-soft hover:bg-sand">
            <XMarkIcon className="size-5" />
          </button>
        </div>
        <ul className="max-h-[58vh] overflow-y-auto p-2">
          {matches.length === 0 && <li className="px-3 py-8 text-center text-[15px] text-ink-soft">لا توجد صفحة بهذا الاسم.</li>}
          {matches.map((n, i) => (
            <li key={n.href}>
              <Link
                href={n.href}
                onMouseEnter={() => setActive(i)}
                onClick={onClose}
                className={cx(
                  "flex min-h-14 items-center gap-3 rounded-2xl px-3 transition-colors",
                  i === safeIndex ? "bg-sand text-ink" : "hover:bg-sand/60",
                )}
              >
                <span className="adm-icon-chip !size-9 !rounded-xl"><n.icon className="size-5" /></span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold leading-tight text-ink">{n.label}</span>
                  <span className="mt-0.5 block truncate text-[12px] leading-tight text-ink-soft">{n.description}</span>
                </span>
                <span className="ms-auto text-[11px] text-ink-soft/70">↵</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[11.5px] text-ink-soft">
          <span>الأسهم للتنقل · مفتاح الإدخال للفتح · مفتاح الخروج للإغلاق</span>
          <span>⌘ + K</span>
        </div>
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
  const [autoRefresh, setAutoRefresh] = useState(true);
  const live = useLive();

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCollapsed(localStorage.getItem("jw_admin_sidebar") === "collapsed");
      // تطبيق تفضيلات العرض المحفوظة (الكثافة وأوصاف القائمة) من صفحة الإعدادات.
      const rootEl = document.querySelector(".admin-root");
      const savedDensity = localStorage.getItem("jw_admin_density") === "compact" ? "compact" : "comfortable";
      if (rootEl) {
        rootEl.setAttribute("data-density", savedDensity);
        rootEl.setAttribute("data-nav-desc", localStorage.getItem("jw_admin_descriptions") || "on");
      }
      // التحديث التلقائي كل 5 ثوانٍ مفعّل افتراضياً ويمكن إيقافه من زر الترويسة.
      setAutoRefresh(localStorage.getItem("jw_admin_autorefresh") !== "0");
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

  // إغلاق درج الجوال بمفتاح Escape.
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
  const wa = useResource(() => (ready && !isLogin ? get<WhatsappStatus>("/admin/whatsapp/status") : Promise.resolve(null)), [ready, isLogin], 10000);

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

  /** تبديل التحديث التلقائي كل 5 ثوانٍ (يُحفظ الاختيار في المتصفح). */
  function toggleAutoRefresh() {
    setAutoRefresh((v) => {
      const next = !v;
      try {
        localStorage.setItem("jw_admin_autorefresh", next ? "1" : "0");
      } catch {
        /* ignore */
      }
      if (next) window.dispatchEvent(new CustomEvent("jw:admin-refresh"));
      return next;
    });
  }

  // تحديث تلقائي شامل كل 5 ثوانٍ لكل موارد الصفحة (يتوقف مؤقتاً حين يكون التبويب مخفياً).
  useEffect(() => {
    if (isLogin || !autoRefresh) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") window.dispatchEvent(new CustomEvent("jw:admin-refresh"));
    }, 5000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, isLogin]);

  const current = [...ALL].sort((a, b) => b.href.length - a.href.length).find((n) => isActive(path, n.href));
  const currentGroup = GROUPS.find((g) => g.items.some((n) => isActive(path, n.href)));
  const count = (k?: BadgeKey) => (k && badges.data ? badges.data[k] : 0);
  const waOk = wa.data?.state === "connected";
  const waWarn = wa.data?.state === "connecting" || wa.data?.state === "qr";
  const waLabel = waOk ? "واتساب متصل" : waWarn ? (wa.data?.state === "qr" ? "بانتظار مسح الرمز" : "جارٍ الاتصال") : "واتساب غير متصل";
  const waTone = waOk ? "adm-pill--ok" : waWarn ? "adm-pill--warn" : "adm-pill--danger";

  if (isLogin) {
    return (
      <ToastProvider>
        <div className="adm-shell min-h-dvh text-[16px] leading-7">{children}</div>
      </ToastProvider>
    );
  }
  if (!ready) {
    return (
      <div className="adm-shell grid min-h-dvh place-items-center gap-3 text-ink-soft" role="status">
        <span className="size-9 animate-spin rounded-full border-4 border-sand-deep border-t-calm" aria-hidden="true" />
        <span className="text-[14px]">جارٍ فتح مساحة نهلى…</span>
      </div>
    );
  }

  return (
    <ToastProvider>
      <DateRangeProvider>
        <LiveWatcher />
        <div className={cx("adm-shell h-dvh overflow-hidden text-[16px] leading-7 lg:grid lg:grid-rows-1", collapsed ? "lg:grid-cols-[5.75rem_1fr]" : "lg:grid-cols-[18.5rem_1fr]")}>
          <a
            href="#admin-content"
            className="sr-only focus:not-sr-only focus:absolute focus:start-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
          >
            تخطّي إلى المحتوى
          </a>

          {/* ——— السيدبار (سطح المكتب) ——— */}
          <aside className="adm-sidebar hidden h-dvh min-h-0 flex-col lg:flex">
            <div className="relative shrink-0 pb-3 pt-5">
              <div className={cx(collapsed ? "px-2" : "px-5")}>
                <Brand collapsed={collapsed} />
              </div>
            </div>
            <nav className={cx("relative min-h-0 flex-1 overflow-y-auto pb-4 [scrollbar-width:thin]", collapsed ? "px-2" : "px-3.5")} aria-label="التنقل الرئيسي">
              <NavList path={path} count={count} collapsed={collapsed} />
            </nav>
            <div className={cx("relative shrink-0 border-t border-[var(--adm-line)] p-3", collapsed && "px-2")}>
              {!collapsed && (
                <>
                  <div className="adm-sidebar-card mb-2 flex items-center gap-2.5">
                    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--adm-surface-2)] text-sm font-bold text-[var(--adm-text)]">
                      {(user?.name ?? "م").slice(0, 1)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold leading-tight text-[var(--adm-text)]">{user?.name ?? "—"}</span>
                      <span className="mt-0.5 block truncate text-[11.5px] leading-tight text-[var(--adm-muted)]">{user?.email ?? ""}</span>
                    </span>
                  </div>
                  {wa.data ? (
                    <Link
                      href="/admin/whatsapp"
                      className={cx(
                        "mb-2 flex items-center gap-2 border px-3 py-2 text-[12px] font-medium transition-colors",
                        waOk
                          ? "border-[rgba(22,163,74,0.3)] bg-[rgba(22,163,74,0.1)] text-[#166534]"
                          : waWarn
                            ? "border-[rgba(217,119,6,0.3)] bg-[rgba(217,119,6,0.1)] text-[#92400e]"
                            : "border-[rgba(220,38,38,0.3)] bg-[rgba(220,38,38,0.08)] text-[#991b1b]",
                      )}
                    >
                      {waOk ? <CheckCircleIcon className="size-4 shrink-0" /> : <ExclamationTriangleIcon className="size-4 shrink-0" />}
                      <span className="truncate">
                        {waOk ? `واتساب متصل · ${wa.data.phone ?? ""}` : waLabel}
                      </span>
                    </Link>
                  ) : (
                    <p className="mb-2 px-3 py-2 text-[12px] text-[var(--adm-muted)]">جارٍ التحقق من حالة واتساب…</p>
                  )}
                </>
              )}
              <button type="button" onClick={() => setConfirmLogout(true)} title="تسجيل الخروج" className={cx("adm-sidebar-btn", collapsed && "justify-center px-1")}>
                <ArrowRightStartOnRectangleIcon className="size-5 shrink-0" />
                {!collapsed && "تسجيل الخروج"}
              </button>
              <button
                type="button"
                onClick={toggleCollapsed}
                aria-label={collapsed ? "توسيع الشريط الجانبي" : "تصغير الشريط الجانبي"}
                title={collapsed ? "توسيع القائمة" : "تصغير القائمة"}
                className={cx("adm-sidebar-btn", collapsed && "justify-center px-1")}
              >
                {collapsed ? <ChevronDoubleRightIcon className="size-5 shrink-0" /> : <><ChevronDoubleLeftIcon className="size-5 shrink-0" />تصغير القائمة</>}
              </button>
            </div>
          </aside>

          <div className="flex h-full min-h-0 min-w-0 flex-col">
            {/* ——— النافبار (الترويسة الرئيسية) ——— */}
            <header className="adm-topbar flex h-16 shrink-0 items-center gap-2 px-3 sm:gap-2.5 sm:px-5 lg:px-7">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="فتح القائمة"
                aria-haspopup="dialog"
                aria-expanded={drawerOpen}
                className="adm-toolbtn adm-toolbtn--mobile-only shrink-0"
              >
                <Bars3Icon className="size-6" />
              </button>

              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-bold text-ink lg:hidden">{current?.label ?? "لوحة التحكم"}</p>
                <nav aria-label="مسار الصفحة" className="adm-breadcrumb hidden lg:flex">
                  <Link href="/admin" className="flex items-center gap-1.5 text-ink-soft transition-colors hover:text-ink">
                    <HomeIcon className="size-4" aria-hidden="true" />
                    لوحة التحكم
                  </Link>
                  {currentGroup && (
                    <>
                      <span aria-hidden="true" className="text-ink-soft/50">‹</span>
                      <span>{currentGroup.label}</span>
                    </>
                  )}
                  {current && (
                    <>
                      <span aria-hidden="true" className="text-ink-soft/50">‹</span>
                      <span className="adm-breadcrumb__current">{current.label}</span>
                    </>
                  )}
                </nav>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                {RANGE_PAGES.includes(path) && <div className="hidden lg:block"><DateRangePicker /></div>}

                <Link
                  href="/admin/visitors"
                  className={cx("adm-pill !px-2.5 sm:!px-3", live && live.online > 0 && "adm-pill--live")}
                  title="الزوار على الموقع الآن"
                  aria-label={`الزوار على الموقع الآن: ${live?.online ?? 0}`}
                >
                  <span className="relative flex size-2" aria-hidden="true">
                    {live && live.online > 0 && <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#E50046]/60 motion-reduce:animate-none" />}
                    <span className={cx("relative inline-flex size-2 rounded-full", live && live.online > 0 ? "bg-[#E50046]" : "bg-ink-soft/40")} />
                  </span>
                  <span className="font-bold tabular-nums text-ink">{live?.online ?? "—"}</span>
                  <span className="hidden text-ink-soft lg:inline">زائر الآن</span>
                </Link>

                {wa.data ? (
                  <Link
                    href="/admin/whatsapp"
                    title={!waOk && wa.data.last_disconnect ? `آخر انقطاع: ${wa.data.last_disconnect.reason || wa.data.last_disconnect.code}` : "حالة جسر واتساب"}
                    aria-label={waLabel}
                    className={cx("adm-pill !px-2.5 sm:!px-3", waTone)}
                  >
                    {waOk ? <CheckCircleIcon className="size-5 shrink-0" /> : <ExclamationTriangleIcon className="size-5 shrink-0" />}
                    <span className="hidden xl:inline">{waLabel}</span>
                  </Link>
                ) : (
                  <span className="adm-pill !px-2.5 sm:!px-3" aria-busy="true" title="جارٍ التحقق من حالة واتساب">
                    <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent opacity-50" aria-hidden="true" />
                    <span className="hidden xl:inline text-ink-soft">جارٍ الفحص</span>
                  </span>
                )}

                <span className="mx-0.5 hidden h-6 w-px bg-line md:block" aria-hidden="true" />

                <button
                  type="button"
                  onClick={toggleAutoRefresh}
                  aria-label={autoRefresh ? "إيقاف التحديث التلقائي" : "تشغيل التحديث التلقائي"}
                  title={autoRefresh ? "التحديث التلقائي يعمل (كل 5 ثوانٍ) — اضغطي للإيقاف" : "التحديث التلقائي متوقف — اضغطي للتشغيل"}
                  aria-pressed={autoRefresh}
                  className={cx("adm-toolbtn adm-toolbtn--sm", autoRefresh && "text-[#C4003C]")}
                >
                  {autoRefresh ? <PauseIcon className="size-5" aria-hidden="true" /> : <PlayIcon className="size-5" aria-hidden="true" />}
                  <span className="hidden xl:inline">{autoRefresh ? "تلقائي 5ث" : "تلقائي متوقف"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  aria-label="بحث سريع في صفحات اللوحة"
                  title="بحث سريع في صفحات اللوحة"
                  className="adm-toolbtn"
                >
                  <MagnifyingGlassIcon className="size-5 xl:size-4" aria-hidden="true" />
                  <span className="hidden xl:inline">بحث سريع</span>
                  <kbd className="hidden bg-transparent px-1 text-[10px] font-semibold text-ink-soft xl:inline" dir="ltr">⌘ K</kbd>
                </button>

                <a
                  href="/"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="فتح الموقع"
                  title="فتح الموقع في تبويب جديد"
                  className="adm-toolbtn adm-toolbtn--wide"
                >
                  <ArrowTopRightOnSquareIcon className="size-5" aria-hidden="true" />
                  <span>الموقع</span>
                </a>
              </div>
            </header>

            {/* ——— المحتوى ——— */}
            <main
              id="admin-content"
              tabIndex={-1}
              className="adm-main min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:pb-10 lg:pt-7"
            >
              <div className="adm-main-inner adm-rise">
                <WhatsappLiveStrip wa={wa.data} />
                {children}
              </div>
            </main>

            {/* ——— شريط سفلي للجوال ——— */}
            <nav className="adm-bottomnav grid shrink-0 grid-cols-6 pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="التنقل السريع">
              {ALL.filter((n) => n.primary).map((n) => {
                const on = isActive(path, n.href);
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    aria-current={on ? "page" : undefined}
                    className={cx("relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors", on ? "text-calm" : "text-ink-soft")}
                  >
                    {on && <span aria-hidden="true" className="absolute top-0 h-0.5 w-8 rounded-full bg-calm" />}
                    <n.icon className={cx("size-6", on && "text-calm")} />
                    {n.short}
                    {n.badge && count(n.badge) > 0 && (
                      <span aria-label={`${count(n.badge)} ${BADGE_LABEL[n.badge]}`} className="absolute end-[22%] top-2 size-2.5 rounded-full bg-bronze ring-2 ring-paper" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* ——— درج القائمة للجوال والتابلت ——— */}
          {drawerOpen && (
            <div className="fixed inset-0 z-[70] bg-black/70 lg:hidden" onClick={() => setDrawerOpen(false)}>
              <aside
                role="dialog"
                aria-modal="true"
                aria-label="قائمة التنقل"
                className="adm-drawer adm-rise absolute inset-y-0 start-0 flex w-[19.5rem] max-w-[88vw] flex-col p-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <Brand />
                  <button type="button" onClick={() => setDrawerOpen(false)} aria-label="إغلاق القائمة" className="grid size-11 shrink-0 place-items-center rounded-xl text-[var(--adm-text)] hover:bg-[var(--adm-surface-2)]">
                    <XMarkIcon className="size-6" />
                  </button>
                </div>
                <nav className="min-h-0 flex-1 overflow-y-auto pb-3" aria-label="التنقل الرئيسي">
                  <NavList path={path} count={count} onNavigate={() => setDrawerOpen(false)} />
                </nav>
                <div className="shrink-0 border-t border-[var(--adm-line)] pt-3">
                  <p className="mb-2 px-2 text-[13.5px] font-semibold text-[var(--adm-text)]">{user?.name ?? "—"}</p>
                  <a href="/" target="_blank" rel="noreferrer" className="adm-sidebar-btn">
                    <ArrowTopRightOnSquareIcon className="size-5 shrink-0" />فتح الموقع
                  </a>
                  <button type="button" onClick={() => setConfirmLogout(true)} className="adm-sidebar-btn !text-[var(--adm-accent-deep)]">
                    <ArrowRightStartOnRectangleIcon className="size-5 shrink-0" />تسجيل الخروج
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
