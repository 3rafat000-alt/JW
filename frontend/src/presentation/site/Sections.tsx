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
import { getSiteContent } from "@/infrastructure/content/siteContent";
import { ChatButton, WhatsAppButton, WhatsAppNumberLine } from "@/presentation/site/Buttons";
import { Ornament, SectionShell, SectionHeading } from "@/presentation/site/Layout";
import MobileNav from "@/presentation/site/MobileNav";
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
  { href: "#about", label: "عن الشيخة" },
  { href: "#method", label: "كيف نبدأ" },
  { href: "#faq", label: "أسئلة شائعة" },
];

/* 1 — الترويسة */
export function Header() {
  return (
    <header className="sticky top-0 z-[45] border-b border-line bg-white/95">
      <div className="jw-shell flex h-[4.5rem] items-center justify-between gap-4">
        <Link href="/" aria-label={BRAND.name} className="flex shrink-0 items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-nahla-light.svg" alt={BRAND.name} width={150} height={40} className="h-10 w-auto" />
        </Link>
        <nav aria-label="التنقل الرئيسي" className="hidden gap-7 md:flex">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-[0.97rem] font-medium text-ink-soft transition-colors hover:text-[#E50046]"
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <WhatsAppButton
            label="واتساب"
            source="header"
            className="!hidden !min-h-[44px] !px-5 !text-[0.95rem] sm:!inline-flex"
          />
          <MobileNav />
        </div>
      </div>
    </header>
  );
}

/* ترويسة الصفحات الداخلية */
export function PageHeader({ source }: { source: string }) {
  return (
    <header className="sticky top-0 z-[var(--jw-z-header)] border-b border-line bg-white/95">
      <div className="jw-shell flex h-[4.5rem] items-center justify-between gap-4">
        <Link href="/" aria-label={BRAND.name} className="flex shrink-0 items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-nahla-light.svg" alt={BRAND.name} width={150} height={40} className="h-10 w-auto" />
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="hidden min-h-11 items-center px-3.5 text-[0.95rem] font-medium text-ink-soft transition-colors hover:text-[#E50046] sm:inline-flex"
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
export async function Hero() {
  const { home } = await getSiteContent();
  const { hero, about } = home;
  return (
    <section id="top" className="relative bg-white pb-0 pt-8 md:pt-12">
      <div className="jw-shell">
        <div className="grid items-center gap-8 md:grid-cols-[1.08fr_.92fr] md:gap-14">
          <div className="unfold">
            <span className="jw-eyebrow mb-4">{hero.eyebrow}</span>
            <h1 className="display text-[clamp(1.95rem,4.4vw,3rem)] leading-[1.24]">{hero.title}</h1>
            <p className="mt-4 max-w-xl text-[1.02rem] leading-[1.9] text-ink-soft">{hero.lead}</p>

            <div className="mt-6 flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center">
              <WhatsAppButton label={hero.primary} source="hero" />
              <ChatButton label={hero.secondary} source="hero_secondary" />
            </div>
            <WhatsAppNumberLine source="hero_number" className="mt-3 !text-[0.9rem]" />

            <p className="mt-4 flex items-start gap-2 text-[0.88rem] leading-7 text-ink-soft">
              <LockClosedIcon className="mt-1 size-4 shrink-0 text-[#E50046]" aria-hidden="true" />
              {hero.note}
            </p>
          </div>

          <div className="relative">
            <div className="relative mx-auto w-full max-w-[400px]">
              <div className="absolute -bottom-3 -start-3 hidden h-28 w-28 bg-[#E50046]/10 sm:block" aria-hidden="true" />
              <figure className="relative overflow-hidden border border-line bg-white p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/portrait-nahla.jpg"
                  alt={about.imageAlt}
                  width={400}
                  height={500}
                  loading="eager"
                  fetchPriority="high"
                  className="aspect-[4/5] w-full object-cover object-[50%_18%] grayscale"
                />
                <figcaption className="flex items-center justify-between gap-2 border-t border-line px-1 pt-2.5 text-[0.8rem] text-ink-soft">
                  <span className="font-semibold text-ink">الشيخة نهلى آل شامان</span>
                  <span>مجلس خاص للنساء</span>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>

        <ul className="mt-9 grid gap-px border-y border-line bg-line sm:grid-cols-3">
          {hero.pillars.map((pillar) => (
            <li key={pillar} className="flex items-center justify-center gap-2 bg-white px-4 py-3.5 text-center text-[0.92rem] font-semibold text-ink">
              <CheckIcon className="size-4 shrink-0 text-[#E50046]" aria-hidden="true" />
              {pillar}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* 2.5 — قصة المجلس (مساحات بيضاء واسعة، بلا بطاقات) */
export async function Story() {
  const { home } = await getSiteContent();
  const { story } = home;
  return (
    <section id="story" className="scroll-mt-20 bg-white py-14 md:py-20" aria-labelledby="story-title">
      <div className="jw-shell">
        <div className="mx-auto max-w-3xl text-center">
          <span className="jw-eyebrow mb-5">{story.eyebrow}</span>
          <h2 id="story-title" className="display text-[clamp(1.7rem,3.6vw,2.5rem)] leading-[1.4] text-ink">
            {story.title}
          </h2>
          <blockquote className="mx-auto mt-8 max-w-2xl border-y border-line py-7">
            <p className="text-[clamp(1.15rem,2.2vw,1.5rem)] font-semibold leading-[1.9] text-[#C4003C]">
              «{story.quote}»
            </p>
          </blockquote>
          <div className="mx-auto mt-8 max-w-2xl space-y-4 text-[1.02rem] leading-[2] text-ink-soft">
            {story.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <p className="mt-8 text-[0.85rem] font-medium tracking-wide text-ink-muted">{story.signature}</p>
        </div>
      </div>
    </section>
  );
}

/* 3 — التعاطف */
export async function Recognition() {
  const { home } = await getSiteContent();
  const { recognition } = home;
  return (
    <SectionShell tone="sand">
      <div className="grid gap-8 md:grid-cols-[.9fr_1.5fr] md:gap-14">
        <div className="md:sticky md:top-24 md:self-start">
          <SectionHeading eyebrow={recognition.eyebrow} title={recognition.title} lead={recognition.lead} />
        </div>
        <ul className="border-t border-line">
          {recognition.items.map((item, i) => (
            <Reveal as="li" key={item} delay={i * 60} className="border-b border-line">
              <div className="flex items-start gap-3.5 py-4">
                <span
                  className="mt-1 grid size-7 shrink-0 place-items-center border border-ink bg-ivory text-[0.82rem] font-semibold tabular-nums text-[#C4003C]"
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <p className="text-[1.03rem] leading-[1.85] text-ink">{item}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </SectionShell>
  );
}

/* 3.5 — لماذا مجلس نهلى */
const VALUE_ICONS: Record<string, typeof SparklesIcon> = {
  listening: ChatBubbleLeftEllipsisIcon,
  ruqya: SparklesIcon,
  honesty: ShieldCheckIcon,
  steps: CheckIcon,
};

const BENTO = [
  "md:col-span-3 md:row-span-2 bg-[#FFF1F4] border-[#E50046]/25 flex-col justify-between min-h-[13.5rem]",
  "md:col-span-3 bg-white border-line",
  "md:col-span-2 bg-[#F7F7F8] border-line",
  "md:col-span-4 bg-white border-line",
];

export async function ValueProps() {
  const { home } = await getSiteContent();
  const { valueProps } = home;
  return (
    <SectionShell id="values" tone="sand">
      <SectionHeading eyebrow={valueProps.eyebrow} title={valueProps.title} lead={valueProps.lead} />
      <ul className="mt-8 grid gap-4 md:grid-cols-6">
        {valueProps.items.map((item, i) => {
          const Icon = VALUE_ICONS[item.key] ?? SparklesIcon;
          const big = i === 0;
          const horizontal = i === 3;
          return (
            <Reveal
              as="li"
              key={item.key}
              delay={i * 60}
              className={`flex h-full border p-5 md:p-6 ${BENTO[i] ?? "md:col-span-3 bg-white border-line"}`}
            >
              <div className={horizontal ? "flex w-full items-start gap-4" : big ? "flex h-full flex-col justify-between" : ""}>
                <span
                  className={
                    big
                      ? "grid size-12 place-items-center border border-[#E50046]/30 bg-white text-[#E50046]"
                      : "grid size-10 shrink-0 place-items-center border border-line bg-white text-[#E50046]"
                  }
                  aria-hidden="true"
                >
                  <Icon className={big ? "size-6" : "size-5"} />
                </span>
                <div className={big ? "mt-8" : horizontal ? "min-w-0" : "mt-4"}>
                  <h3
                    className={
                      big
                        ? "text-[clamp(1.25rem,2vw,1.6rem)] font-semibold leading-snug text-ink"
                        : "text-[1.05rem] font-semibold leading-snug text-ink"
                    }
                  >
                    {item.title}
                  </h3>
                  <p className={big ? "mt-2 max-w-md text-[0.99rem] leading-[1.9] text-ink-soft" : "mt-1.5 text-[0.94rem] leading-[1.85] text-ink-soft"}>
                    {item.body}
                  </p>
                </div>
              </div>
            </Reveal>
          );
        })}
      </ul>
    </SectionShell>
  );
}

/* 4 — أبواب المجلس (الخدمات) */
export async function Services() {
  const { home } = await getSiteContent();
  const { servicesIntro, serviceDoors } = home;
  return (
    <SectionShell id="services">
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <SectionHeading eyebrow={servicesIntro.eyebrow} title={servicesIntro.title} lead={servicesIntro.lead} />
        <Link
          href={servicesIntro.allHref}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 border border-ink px-4 text-[0.94rem] font-semibold text-ink transition-colors hover:bg-sand"
        >
          {servicesIntro.allLabel}
          <span aria-hidden="true">←</span>
        </Link>
      </div>

      <ol className="mt-8 grid gap-x-10 border-t border-line md:grid-cols-2">
        {serviceDoors.map((door, i) => {
          const Icon = DOOR_ICONS[door.icon];
          return (
            <Reveal as="li" key={door.href} delay={i * 40} className="border-b border-line">
              <Link
                href={door.href}
                className="group flex items-start gap-4 py-5 transition-colors duration-200"
              >
                <span className="mt-0.5 hidden w-7 shrink-0 text-[0.82rem] font-bold tabular-nums text-ink-muted transition-colors group-hover:text-[#E50046] sm:block" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="mt-0.5 grid size-10 shrink-0 place-items-center border border-line bg-[#F7F7F8] text-ink transition-colors group-hover:border-[#E50046] group-hover:bg-[#E50046] group-hover:text-white">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <h3 className="text-[1.08rem] font-semibold leading-snug text-ink transition-colors group-hover:text-[#E50046]">
                    {door.title}
                  </h3>
                  <p className="mt-1 text-[0.93rem] leading-[1.8] text-ink-soft">{door.body}</p>
                  <span className="mt-2 inline-flex items-center gap-1.5 text-[0.88rem] font-semibold text-[#C4003C]">
                    التفاصيل
                    <span aria-hidden="true" className="transition-transform duration-300 group-hover:-translate-x-1">←</span>
                  </span>
                </span>
              </Link>
            </Reveal>
          );
        })}
      </ol>
    </SectionShell>
  );
}

/* 5 — عن الشيخة */
export function Portrait({ alt, className = "" }: { alt: string; className?: string }) {
  return (
    <div className={`relative mx-auto w-full max-w-[290px] ${className}`}>
      <div className="overflow-hidden border border-line bg-white p-1.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/portrait-nahla.jpg"
          alt={alt}
          width={400}
          height={500}
          className="aspect-[4/5] w-full object-cover object-[50%_18%] grayscale"
        />
      </div>
      <Ornament className="mt-4 opacity-70" />
    </div>
  );
}

export async function About() {
  const { home } = await getSiteContent();
  const { about } = home;
  return (
    <SectionShell id="about" tone="sand">
      <div className="grid items-center gap-9 md:grid-cols-[.8fr_1.4fr] md:gap-14">
        <Portrait alt={about.imageAlt} />
        <div>
          <SectionHeading eyebrow={about.eyebrow} title={about.title} />
          <div className="mt-5 space-y-3.5 text-[1.02rem] leading-[1.9] text-ink-soft">
            {about.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <ul className="mt-6 grid gap-2.5 border-t border-line pt-4">
            {about.facts.map((fact) => (
              <li key={fact} className="flex items-center gap-2.5 text-[0.95rem] font-medium text-ink">
                <CheckIcon className="size-4 shrink-0 text-calm" aria-hidden="true" />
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
export async function Method() {
  const { home } = await getSiteContent();
  const { method } = home;
  return (
    <SectionShell id="method">
      <SectionHeading eyebrow={method.eyebrow} title={method.title} lead={method.lead} />
      <ol className="mt-8 max-w-3xl">
        {method.steps.map((step, i) => (
          <Reveal as="li" key={step.title} delay={i * 60} className="grid gap-3.5 border-t border-line py-6 last:border-b md:grid-cols-[3rem_1fr]">
            <span className="grid size-10 place-items-center bg-[#E50046] text-[1rem] font-semibold text-white" aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <h3 className="text-[1.15rem] font-semibold">{step.title}</h3>
              <p className="mt-1.5 text-[0.98rem] leading-[1.85] text-ink-soft">{step.body}</p>
            </div>
          </Reveal>
        ))}
      </ol>
    </SectionShell>
  );
}

/* 7 — المبادئ */
export async function Principles() {
  const { home } = await getSiteContent();
  const { principles } = home;
  return (
    <SectionShell tone="deep">
      <SectionHeading eyebrow={principles.eyebrow} title={principles.title} lead={principles.lead} />
      <div className="mt-8 grid gap-4 md:grid-cols-2 md:gap-5">
        <Reveal className="border-t-2 border-ink bg-paper p-5 md:p-6">
          <h3 className="flex items-center gap-2.5 text-[1.15rem] font-semibold text-ink">
            <ShieldCheckIcon className="size-5" aria-hidden="true" />
            {principles.does.title}
          </h3>
          <ul className="mt-4 space-y-2.5">
            {principles.does.items.map((item) => (
              <li key={item} className="flex gap-3 text-[0.98rem] leading-[1.8]">
                <CheckIcon className="mt-1.5 size-4 shrink-0 text-calm" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={80} className="border-t-2 border-[#E50046] bg-paper p-5 md:p-6">
          <h3 className="flex items-center gap-2.5 text-[1.15rem] font-semibold text-[#C4003C]">
            <XMarkIcon className="size-5" aria-hidden="true" />
            {principles.doesnt.title}
          </h3>
          <ul className="mt-4 space-y-2.5">
            {principles.doesnt.items.map((item) => (
              <li key={item} className="flex gap-3 text-[0.98rem] leading-[1.8]">
                <XMarkIcon className="mt-1.5 size-4 shrink-0 text-danger" aria-hidden="true" />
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
export async function Privacy() {
  const { home } = await getSiteContent();
  const { privacy } = home;
  return (
    <SectionShell>
      <div className="grid gap-8 md:grid-cols-[.9fr_1.5fr] md:gap-14">
        <div>
          <span className="mb-4 grid size-12 place-items-center border border-line bg-white text-[#E50046]">
            <LockClosedIcon className="size-6" aria-hidden="true" />
          </span>
          <SectionHeading eyebrow={privacy.eyebrow} title={privacy.title} lead={privacy.lead} />
        </div>
        <ul className="grid gap-x-8 gap-y-3.5 sm:grid-cols-2">
          {privacy.items.map((item) => (
            <li key={item} className="flex gap-3 border-t border-line pt-3.5 text-[0.98rem] leading-[1.8]">
              <CheckIcon className="mt-1.5 size-4 shrink-0 text-calm" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </SectionShell>
  );
}

/* 9 — الأسئلة الشائعة */
export async function Faq({
  items,
  title,
  eyebrow,
  tone = "ivory",
}: {
  items?: FaqItem[];
  title?: string;
  eyebrow?: string;
  tone?: "ivory" | "sand";
}) {
  const { faqs } = await getSiteContent();
  const resolvedItems = items ?? faqs.homeFaq.items;
  const resolvedTitle = title ?? faqs.homeFaq.title;
  const resolvedEyebrow = eyebrow ?? faqs.homeFaq.eyebrow;
  return (
    <SectionShell id="faq" tone={tone}>
      <div className="mx-auto max-w-3xl">
        <SectionHeading eyebrow={resolvedEyebrow} title={resolvedTitle} />
        <div className="mt-6 border-y border-line">
          {resolvedItems.map((item) => (
            <details key={item.q} className="group border-b border-line py-0.5 last:border-b-0">
              <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 text-[1.02rem] font-semibold text-ink transition-colors hover:text-[#E50046] [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronDownIcon className="size-5 shrink-0 text-[#E50046] transition-transform duration-300 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="pb-4 pe-8 text-[0.97rem] leading-[1.9] text-ink-soft">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </SectionShell>
  );
}

/* 11 — تجهيز الرسالة */
export async function Prepare() {
  const { faqs } = await getSiteContent();
  const { prepare } = faqs;
  return (
    <SectionShell tone="sand">
      <div className="grid gap-8 md:grid-cols-[.9fr_1.5fr] md:gap-14">
        <div>
          <span className="mb-4 grid size-12 place-items-center border border-line bg-paper text-ink">
            <PencilSquareIcon className="size-6" aria-hidden="true" />
          </span>
          <SectionHeading eyebrow={prepare.eyebrow} title={prepare.title} lead={prepare.lead} />
        </div>
        <div>
          <ol className="border-t border-line">
            {prepare.items.map((item, i) => (
              <li key={item} className="flex gap-3.5 border-b border-line py-3.5 text-[0.97rem] leading-[1.85]">
                <span className="font-semibold tabular-nums text-bronze-deep" aria-hidden="true">{i + 1}</span>
                {item}
              </li>
            ))}
          </ol>
          <p className="mt-4 flex gap-2 text-[0.93rem] leading-[1.85] text-ink-soft">
            <ShieldExclamationIcon className="mt-1 size-5 shrink-0" aria-hidden="true" />
            {prepare.note}
          </p>
        </div>
      </div>
    </SectionShell>
  );
}

/* 12 — الدعوة الختامية */
export async function FinalCta() {
  const { home } = await getSiteContent();
  const { finalCta } = home;
  return (
    <section className="relative overflow-hidden border-y border-[#E50046]/20 bg-[#FFF1F4] py-12 text-ink md:py-16">
      <div className="jw-shell relative">
        <Ornament className="mx-auto mb-6 max-w-xs opacity-80" />
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 bg-[#E50046] px-3.5 py-1 text-[0.82rem] font-semibold text-white">
            {finalCta.eyebrow}
          </span>
          <h2 className="display mt-3.5 text-[clamp(1.65rem,3.4vw,2.2rem)]">{finalCta.title}</h2>
          <p className="mt-4 text-[1.02rem] leading-[1.9] text-ink-soft">{finalCta.body}</p>
          <div className="mt-6 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
            <WhatsAppButton label={finalCta.primary} source="final_cta" />
            <ChatButton label={finalCta.secondary} source="final_cta_secondary" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* 13 — التذييل */
export async function Footer() {
  const { home } = await getSiteContent();
  const { footerLinks } = home;
  return (
    <footer className="border-t border-line bg-sand/60 pb-28 pt-8 text-ink-soft md:pb-10">
      <div className="jw-shell">
        <div className="grid gap-6 md:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="text-[1.2rem] font-semibold text-ink">{BRAND.name}</p>
            <p className="mt-1 text-[0.95rem] text-ink-soft">{BRAND.tagline}</p>
            <p className="mt-3 max-w-md text-[0.92rem] leading-[1.85] text-ink-soft">
              مجلس خاص للنساء: إصغاء صادق، ورقية شرعية وأسباب مشروعة، بسرّية تامة — بلا وعود ولا ضغط.
            </p>
          </div>
          <nav aria-label="روابط التذييل" className="flex flex-wrap content-start gap-x-5 gap-y-0.5 md:justify-end">
            {footerLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-10 items-center px-1 text-[0.93rem] transition-colors hover:text-[#E50046]"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <p className="mt-6 max-w-3xl border-t border-line pt-5 text-[0.85rem] leading-[1.85] text-ink-muted">{BRAND.disclaimer}</p>
        <p className="mt-3 text-[0.83rem] text-ink-muted">© {new Date().getFullYear()} {BRAND.name}. جميع الحقوق محفوظة.</p>
      </div>
    </footer>
  );
}
