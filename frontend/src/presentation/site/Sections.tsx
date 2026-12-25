import Link from "next/link";
import {
  CheckIcon,
  ChatBubbleLeftEllipsisIcon,
  ChevronDownIcon,
  HeartIcon,
  HomeModernIcon,
  LockClosedIcon,
  MoonIcon,
  PencilSquareIcon,
  ShieldCheckIcon,
  ShieldExclamationIcon,
  SparklesIcon,
  SunIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { BRAND } from "@/domain/brand/Brand";
import type { FaqItem } from "@/domain/consultation/Faq";
import type { ServiceDoor } from "@/domain/consultation/ServiceDoor";
import { assistant, about, finalCta, footerLinks, hero, method, principles, privacy, recognition, serviceDoors } from "@/content/home";
import { homeFaq } from "@/content/faqs";
import { ChatButton, WhatsAppButton, WhatsAppNumberLine } from "@/presentation/site/Buttons";
import { Ornament, SectionShell, SectionHeading } from "@/presentation/site/Layout";
import Reveal from "@/presentation/site/Reveal";

/* ——————————————————————————————— */
/* أيقونات أبواب المجلس */
const DOOR_ICONS: Record<ServiceDoor["icon"], typeof SparklesIcon> = {
  sparkles: SparklesIcon,
  heart: HeartIcon,
  shield: ShieldCheckIcon,
  home: HomeModernIcon,
  moon: MoonIcon,
  leaf: SunIcon,
};

const NAV = [
  { href: "#services", label: "الأقسام" },
  { href: "#about", label: "عنّي" },
  { href: "#method", label: "كيف نبدأ" },
  { href: "#faq", label: "أسئلة شائعة" },
];

/* 1 — الترويسة */
export function Header() {
  return (
    <header className="sticky top-0 z-[var(--jw-z-header)] border-b border-line/80 bg-ivory/95 backdrop-blur supports-[backdrop-filter]:bg-ivory/85">
      <div className="jw-shell flex h-[4.5rem] items-center justify-between gap-4">
        <Link href="/" aria-label={BRAND.name} className="flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo.svg" alt={BRAND.name} width={150} height={40} className="h-10 w-auto" />
        </Link>
        <nav aria-label="التنقل الرئيسي" className="hidden gap-7 md:flex">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-[1rem] font-medium text-ink-soft transition-colors hover:text-ink hover:underline hover:decoration-bronze hover:underline-offset-4"
            >
              {item.label}
            </a>
          ))}
        </nav>
        <WhatsAppButton label="واتساب" source="header" className="!min-h-[44px] !px-5 !text-[0.95rem]" />
      </div>
    </header>
  );
}

/* ترويسة الصفحات الداخلية */
export function PageHeader({ source }: { source: string }) {
  return (
    <header className="sticky top-0 z-[var(--jw-z-header)] border-b border-line/80 bg-ivory/95 backdrop-blur supports-[backdrop-filter]:bg-ivory/85">
      <div className="jw-shell flex h-[4.5rem] items-center justify-between gap-4">
        <Link href="/" aria-label={BRAND.name} className="flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo.svg" alt={BRAND.name} width={150} height={40} className="h-10 w-auto" />
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="hidden min-h-11 items-center rounded-xl px-3.5 text-[0.95rem] font-medium text-ink-soft transition-colors hover:bg-sand hover:text-ink sm:inline-flex"
          >
            الرئيسية
          </Link>
          <WhatsAppButton label="واتساب" source={source} className="!min-h-[44px] !px-5 !text-[0.95rem]" />
        </div>
      </div>
    </header>
  );
}

/* 2 — البداية */
export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden bg-ivory pb-14 pt-10 md:pb-20 md:pt-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 start-1/2 h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-calm-wash/70 blur-3xl md:start-1/3"
      />
      <div className="jw-shell relative grid items-center gap-12 md:grid-cols-[1.15fr_.85fr] md:gap-16">
        <div className="unfold">
          <span className="jw-eyebrow mb-5">{hero.eyebrow}</span>
          <h1 className="display text-[2.3rem] md:text-[3.35rem]">{hero.title}</h1>
          <p className="mt-6 max-w-xl text-[1.1rem] leading-[1.95] text-ink-soft">{hero.lead}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <WhatsAppButton label={hero.primary} source="hero" />
            <ChatButton label={hero.secondary} source="hero" />
          </div>
          <WhatsAppNumberLine source="hero_number" className="mt-4" />
          <p className="mt-6 flex items-start gap-2 text-[0.97rem] text-ink-soft">
            <LockClosedIcon className="mt-1 size-5 shrink-0 text-bronze-deep" aria-hidden="true" />
            {hero.note}
          </p>
          <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[0.95rem] font-semibold text-bronze-deep" aria-label="وعود المجلس">
            {hero.pillars.map((pillar) => (
              <li key={pillar} className="flex items-center gap-2">
                <span className="size-1.5 rotate-45 bg-gold" aria-hidden="true" />
                {pillar}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative">
          <div className="relative mx-auto w-full max-w-[330px]">
            <div className="soft-lift overflow-hidden rounded-t-[10rem] rounded-b-[1.75rem] border border-line bg-sand-deep p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/portrait.jpg"
                alt={about.imageAlt}
                width={400}
                height={500}
                className="aspect-[4/5] w-full rounded-t-[9rem] rounded-b-[1.25rem] object-cover object-[50%_22%]"
              />
            </div>
            <div className="absolute -bottom-5 left-1/2 w-[min(19rem,92%)] -translate-x-1/2">
              <ChatButton
                label="جرّبي تسأليني هنا"
                source="hero_portrait"
                className="w-full !min-h-[56px] !rounded-2xl !border !border-line !bg-paper !text-ink !shadow-[var(--jw-shadow-lift)]"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* 3 — التعاطف */
export function Recognition() {
  return (
    <SectionShell tone="sand">
      <div className="grid gap-10 md:grid-cols-[.9fr_1.5fr] md:gap-16">
        <div className="md:sticky md:top-28 md:self-start">
          <SectionHeading eyebrow={recognition.eyebrow} title={recognition.title} lead={recognition.lead} />
        </div>
        <ul className="border-t border-line">
          {recognition.items.map((item, i) => (
            <Reveal as="li" key={item} delay={i * 60} className="border-b border-line">
              <div className="flex items-start gap-4 py-5">
                <span
                  className="mt-1.5 grid size-8 shrink-0 place-items-center rounded-full border border-bronze/40 bg-ivory text-[0.9rem] font-semibold text-bronze-deep"
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <p className="text-[1.1rem] leading-[1.9] text-ink">{item}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </SectionShell>
  );
}

/* 4 — أبواب المجلس (الخدمات) */
export function Services() {
  return (
    <SectionShell id="services">
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <SectionHeading eyebrow="أبواب المجلس" title="من أي باب تحبين نبدأ؟" lead="كل باب يشرح بصدق وش نقدّمه وش ما نقدّمه. اختاري الأقرب لقلبكِ، وإذا ما عرفتِ من وين تبدأين — اكتبي لي وأنا أدلّك." />
        <Link
          href="/s"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-bronze/50 px-5 text-[0.97rem] font-semibold text-bronze-deep transition-colors hover:bg-sand"
        >
          كل الأقسام
          <span aria-hidden="true">←</span>
        </Link>
      </div>

      <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {serviceDoors.map((door, i) => {
          const Icon = DOOR_ICONS[door.icon];
          return (
            <Reveal as="li" key={door.href} delay={i * 50}>
              <Link
                href={door.href}
                className="group flex h-full flex-col rounded-[var(--jw-radius-lg)] border border-line bg-paper p-6 transition-all duration-300 ease-[var(--jw-ease-out)] hover:-translate-y-1 hover:border-bronze/50 hover:shadow-[var(--jw-shadow-lift)]"
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-sand text-bronze-deep transition-colors group-hover:bg-calm-wash group-hover:text-calm-deep">
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-[1.2rem] font-semibold leading-snug text-ink">{door.title}</h3>
                <p className="mt-2 flex-1 text-[1rem] leading-[1.85] text-ink-soft">{door.body}</p>
                <span className="mt-5 inline-flex items-center gap-2 text-[0.95rem] font-semibold text-calm-deep">
                  التفاصيل
                  <span aria-hidden="true" className="transition-transform duration-300 group-hover:-translate-x-1">←</span>
                </span>
              </Link>
            </Reveal>
          );
        })}
      </ul>
    </SectionShell>
  );
}

/* 5 — عن الشيخة */
export function Portrait({ alt, className = "" }: { alt: string; className?: string }) {
  return (
    <div className={`relative mx-auto w-full max-w-[320px] ${className}`}>
      <div className="soft-lift overflow-hidden rounded-t-[10rem] rounded-b-[1.75rem] border border-line bg-sand-deep p-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/portrait.jpg"
          alt={alt}
          width={400}
          height={500}
          className="aspect-[4/5] w-full rounded-t-[9rem] rounded-b-[1.25rem] object-cover object-[50%_22%]"
        />
      </div>
      <Ornament className="mt-4 opacity-70" />
    </div>
  );
}

export function About() {
  return (
    <SectionShell id="about" tone="sand">
      <div className="grid items-center gap-12 md:grid-cols-[.8fr_1.4fr] md:gap-16">
        <Portrait alt={about.imageAlt} />
        <div>
          <SectionHeading eyebrow={about.eyebrow} title={about.title} />
          <div className="mt-6 space-y-4 text-[1.08rem] leading-[1.95] text-ink-soft">
            {about.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <ul className="mt-7 grid gap-3 border-t border-line pt-5">
            {about.facts.map((fact) => (
              <li key={fact} className="flex items-center gap-2.5 font-medium text-ink">
                <CheckIcon className="size-5 shrink-0 text-calm" aria-hidden="true" />
                {fact}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </SectionShell>
  );
}

/* 6 — كيف نبدأ */
export function Method() {
  return (
    <SectionShell id="method">
      <SectionHeading eyebrow={method.eyebrow} title={method.title} lead={method.lead} />
      <ol className="mt-10 max-w-3xl">
        {method.steps.map((step, i) => (
          <Reveal as="li" key={step.title} delay={i * 60} className="grid gap-4 border-t border-line py-7 last:border-b md:grid-cols-[3.5rem_1fr]">
            <span className="grid size-11 place-items-center rounded-full bg-ink text-[1.1rem] font-semibold text-paper" aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <h3 className="text-[1.25rem] font-semibold">{step.title}</h3>
              <p className="mt-2 leading-[1.9] text-ink-soft">{step.body}</p>
            </div>
          </Reveal>
        ))}
      </ol>
    </SectionShell>
  );
}

/* 7 — المبادئ */
export function Principles() {
  return (
    <SectionShell tone="deep">
      <SectionHeading eyebrow={principles.eyebrow} title={principles.title} lead={principles.lead} />
      <div className="mt-10 grid gap-5 md:grid-cols-2 md:gap-6">
        <Reveal className="rounded-[var(--jw-radius-lg)] border border-calm/20 bg-paper p-6 md:p-7">
          <h3 className="flex items-center gap-2.5 text-[1.25rem] font-semibold text-calm-deep">
            <ShieldCheckIcon className="size-6" aria-hidden="true" />
            {principles.does.title}
          </h3>
          <ul className="mt-5 space-y-3">
            {principles.does.items.map((item) => (
              <li key={item} className="flex gap-3 leading-[1.85]">
                <CheckIcon className="mt-1.5 size-5 shrink-0 text-calm" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={80} className="rounded-[var(--jw-radius-lg)] border border-danger/20 bg-paper p-6 md:p-7">
          <h3 className="flex items-center gap-2.5 text-[1.25rem] font-semibold text-danger">
            <XMarkIcon className="size-6" aria-hidden="true" />
            {principles.doesnt.title}
          </h3>
          <ul className="mt-5 space-y-3">
            {principles.doesnt.items.map((item) => (
              <li key={item} className="flex gap-3 leading-[1.85]">
                <XMarkIcon className="mt-1.5 size-5 shrink-0 text-danger" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </SectionShell>
  );
}

/* 8 — الخصوصية */
export function Privacy() {
  return (
    <SectionShell>
      <div className="grid gap-10 md:grid-cols-[.9fr_1.5fr] md:gap-16">
        <div>
          <span className="mb-5 grid size-14 place-items-center rounded-2xl bg-calm-wash text-calm-deep">
            <LockClosedIcon className="size-7" aria-hidden="true" />
          </span>
          <SectionHeading eyebrow={privacy.eyebrow} title={privacy.title} lead={privacy.lead} />
        </div>
        <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {privacy.items.map((item) => (
            <li key={item} className="flex gap-3 border-t border-line pt-4 leading-[1.85]">
              <CheckIcon className="mt-1.5 size-5 shrink-0 text-calm" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </SectionShell>
  );
}

/* 9 — التعريف بالمساعدة */
export function AssistantIntro() {
  return (
    <SectionShell tone="sand">
      <div className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr] md:gap-16">
        <div>
          <SectionHeading eyebrow={assistant.eyebrow} title={assistant.title} lead={assistant.body} />
          <ul className="mt-6 space-y-3">
            {assistant.points.map((point) => (
              <li key={point} className="flex gap-3 leading-[1.85]">
                <ChatBubbleLeftEllipsisIcon className="mt-1.5 size-5 shrink-0 text-calm" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <ChatButton label={assistant.cta} source="assistant_section" className="!bg-ink !text-paper hover:!bg-bronze-deep" />
          </div>
        </div>
        <div className="soft-lift border border-line bg-paper p-6 md:p-7" aria-label="مثال على المحادثة">
          <div className="mb-5 flex items-center gap-3 border-b border-line pb-4">
            <div className="grid size-11 place-items-center rounded-full bg-ink font-semibold text-paper" aria-hidden="true">أ</div>
            <div className="leading-tight">
              <p className="font-semibold">أمينة</p>
              <p className="text-sm text-ink-soft">مساعدة الشيخة جواهر · تسمعكِ الآن</p>
            </div>
          </div>
          <div className="space-y-4 text-[1rem]">
            <p className="w-fit max-w-[88%] rounded-2xl rounded-ss-sm bg-sand px-4 py-3">هلا والله فيج 🤍 قولي لي وش اللي مضايقكِ، وأنا سامعتكِ.</p>
            <p className="ms-auto w-fit max-w-[88%] rounded-2xl rounded-se-sm bg-ink px-4 py-3 text-paper">أحس إن حياتي متعطّلة من سنة وما أعرف من وين أبدأ.</p>
            <p className="w-fit max-w-[88%] rounded-2xl rounded-ss-sm bg-sand px-4 py-3">أفهمكِ… خليني أسمعكِ أولاً، ونرتّب الخطوة الأولى معاً بهدوء.</p>
          </div>
        </div>
      </div>
    </SectionShell>
  );
}

/* 10 — الأسئلة الشائعة */
export function Faq({
  items = homeFaq.items,
  title = homeFaq.title,
  eyebrow = homeFaq.eyebrow,
  tone = "ivory",
}: {
  items?: FaqItem[];
  title?: string;
  eyebrow?: string;
  tone?: "ivory" | "sand";
}) {
  return (
    <SectionShell id="faq" tone={tone}>
      <div className="mx-auto max-w-3xl">
        <SectionHeading eyebrow={eyebrow} title={title} />
        <div className="mt-8 border-y border-line">
          {items.map((item) => (
            <details key={item.q} className="group border-b border-line py-1 last:border-b-0">
              <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-4 text-[1.1rem] font-semibold [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronDownIcon className="size-5 shrink-0 text-bronze-deep transition-transform duration-300 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="pb-5 pe-8 leading-[1.9] text-ink-soft">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </SectionShell>
  );
}

/* 11 — تجهيز الرسالة */
export function Prepare() {
  return (
    <SectionShell tone="sand">
      <div className="grid gap-10 md:grid-cols-[.9fr_1.5fr] md:gap-16">
        <div>
          <span className="mb-5 grid size-14 place-items-center rounded-2xl bg-paper text-bronze-deep">
            <PencilSquareIcon className="size-7" aria-hidden="true" />
          </span>
          <SectionHeading eyebrow="قبل الرسالة" title="إن حبّيتِ تجهّزين رسالتك" lead="ما تحتاجين شيء معقّد. هذي أسئلة تساعدكِ تبدأين بسهولة." />
        </div>
        <div>
          <ol className="border-t border-line">
            {["شو اللي يوجعك أكثر الآن، بجملة أو جملتين؟", "من متى بدأ الشعور؟", "شو تتمنين تخرجي به من الجلسة؟", "جرّبتِ شي قبل كذا، وكيف كان؟", "شو وقت يناسبكِ ويريحكِ للجلسة؟"].map((item, i) => (
              <li key={item} className="flex gap-4 border-b border-line py-4 leading-[1.85]">
                <span className="font-semibold text-bronze-deep" aria-hidden="true">{i + 1}</span>
                {item}
              </li>
            ))}
          </ol>
          <p className="mt-5 flex gap-2 text-[0.97rem] text-ink-soft">
            <ShieldExclamationIcon className="mt-1 size-5 shrink-0" aria-hidden="true" />
            إن ما حبّيتِ تجاوبين على شيء، تجاوزيه. أنتِ من يقرر وش تشاركينه.
          </p>
        </div>
      </div>
    </SectionShell>
  );
}

/* 12 — الدعوة الختامية */
export function FinalCta() {
  return (
    <section className="relative overflow-hidden bg-ink py-16 text-paper md:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 start-1/2 h-[26rem] w-[26rem] -translate-x-1/2 rounded-full bg-bronze/25 blur-3xl"
      />
      <div className="jw-shell relative">
        <Ornament className="mx-auto mb-8 max-w-xs opacity-80" />
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-paper/20 px-4 py-1 text-[0.85rem] font-semibold text-gold">
            {finalCta.eyebrow}
          </span>
          <h2 className="display mt-4 text-[1.9rem] md:text-[2.5rem]">{finalCta.title}</h2>
          <p className="mt-5 text-[1.1rem] leading-[1.9] text-paper/75">{finalCta.body}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <WhatsAppButton label={finalCta.primary} source="final_cta" />
            <ChatButton label={finalCta.secondary} source="final_cta" variant="light" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* 13 — التذييل */
export function Footer() {
  return (
    <footer className="bg-ink pb-28 pt-6 text-paper/80 md:pb-12">
      <div className="jw-shell">
        <div className="thread !bg-none border-t border-paper/15" aria-hidden="true" />
        <div className="flex flex-col gap-6 pt-8 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-[1.3rem] font-semibold text-paper">{BRAND.name}</p>
            <p className="mt-1 text-paper/65">{BRAND.tagline}</p>
          </div>
          <nav aria-label="روابط التذييل" className="flex flex-wrap gap-x-6 gap-y-2">
            {footerLinks.map((link) => (
              <Link key={link.href} href={link.href} className="inline-flex min-h-11 items-center px-1 hover:text-paper">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <p className="mt-8 max-w-3xl text-[0.93rem] leading-[1.9] text-paper/65">{BRAND.disclaimer}</p>
        <p className="mt-6 text-[0.9rem] text-paper/50">© {new Date().getFullYear()} {BRAND.name}. جميع الحقوق محفوظة.</p>
      </div>
    </footer>
  );
}
