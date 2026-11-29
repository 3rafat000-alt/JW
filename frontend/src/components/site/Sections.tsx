import {
  CheckIcon, XMarkIcon, LockClosedIcon, ChevronDownIcon,
  ChatBubbleLeftRightIcon, PencilSquareIcon, ShieldExclamationIcon,
} from "@heroicons/react/24/outline";
import {
  about, assistant, faq, finalCta, footer, hero, method, prepare, principles, privacy,
  recognition, services, brand, nav,
} from "@/content/site";
import Link from "next/link";
import { ChatButton, WhatsAppButton, WhatsAppNumberLine } from "./Buttons";

function Wrap({ id, tone = "paper", children }: { id?: string; tone?: "paper" | "sand" | "deep"; children: React.ReactNode }) {
  const bg = tone === "paper" ? "bg-paper" : tone === "sand" ? "bg-sand" : "bg-sand-deep";
  return (
    <section id={id} className={`${bg} scroll-mt-20 py-16 md:py-24`}>
      <div className="mx-auto w-full max-w-6xl px-5 md:px-8">
        <div className="thread mb-10 md:mb-14" aria-hidden="true" />
        {children}
      </div>
    </section>
  );
}

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="display text-[1.8rem] md:text-[2.35rem]">{children}</h2>;
}

function Portrait({ alt }: { alt: string }) {
  return (
    <div className="relative mx-auto w-full max-w-[330px]">
      <div className="soft-lift overflow-hidden rounded-t-[170px] rounded-b-3xl border border-line bg-sand-deep">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/portrait.jpg" alt={alt} width={400} height={500}
          className="aspect-[4/5] w-full object-cover object-[50%_22%]" />
      </div>
    </div>
  );
}

/* 1 — الترويسة */
export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 md:px-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <a href="#top" aria-label={brand.name}><img src="/brand/logo.svg" alt={brand.name} width={150} height={40} className="h-11 w-auto" /></a>
        <nav aria-label="التنقل الرئيسي" className="hidden gap-7 md:flex">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className="text-[1rem] font-medium text-ink-soft hover:text-ink hover:underline hover:decoration-bronze hover:underline-offset-4">{n.label}</a>
          ))}
        </nav>
        <WhatsAppButton label="واتساب" source="header" className="!min-h-[44px] !px-5" />
      </div>
    </header>
  );
}

/* 2 — البداية */
export function Hero() {
  return (
    <section id="top" className="bg-paper pb-14 pt-10 md:pb-20 md:pt-14">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 md:grid-cols-[1.2fr_.8fr] md:gap-16 md:px-8">
        <div className="unfold">
          <h1 className="display text-[2.35rem] md:text-[3.5rem]">{hero.title}</h1>
          <p className="mt-6 max-w-xl text-[1.12rem] leading-[1.95] text-ink-soft">{hero.body}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <WhatsAppButton label={hero.primary} source="hero" />
            <ChatButton label={hero.secondary} source="hero" />
          </div>
          <WhatsAppNumberLine source="hero_number" className="mt-4" />
          <p className="mt-6 flex items-start gap-2 text-[0.98rem] text-ink-soft">
            <LockClosedIcon className="mt-1 size-5 shrink-0 text-bronze-deep" aria-hidden="true" />
            {hero.note}
          </p>
        </div>
        <div className="relative">
          <Portrait alt={about.imageAlt} />
          <ChatButton
            label="جرّبي تسأليني هنا"
            source="hero_portrait"
            className="soft-lift absolute -bottom-5 left-1/2 w-[min(19rem,90%)] -translate-x-1/2 !bg-paper !text-ink !min-h-[56px] !rounded-2xl !border !border-line"
          />
        </div>
      </div>
    </section>
  );
}

/* 3 — التعاطف */
export function Recognition() {
  return (
    <Wrap tone="sand">
      <div className="grid gap-10 md:grid-cols-[.9fr_1.5fr] md:gap-16">
        <div className="md:sticky md:top-28 md:self-start">
          <H2>{recognition.title}</H2>
          <p className="mt-5 text-ink-soft">{recognition.lead}</p>
        </div>
        <ul className="border-t border-line">
          {recognition.items.map((t) => (
            <li key={t} className="border-b border-line py-5 text-[1.12rem] leading-[1.9] first:pt-2">{t}</li>
          ))}
        </ul>
      </div>
    </Wrap>
  );
}

/* 4 — الخدمات */
export function Services() {
  return (
    <Wrap id="services">
      <div className="max-w-2xl">
        <H2>{services.title}</H2>
        <p className="mt-5 text-ink-soft">{services.lead}</p>
      </div>
      <ol className="mt-10 border-t border-line">
        {services.items.map((s, i) => (
          <li key={s.title} className="grid gap-3 border-b border-line py-7 md:grid-cols-[3rem_1fr_1.3fr_auto] md:items-baseline md:gap-8">
            <span className="text-[1rem] font-semibold text-bronze-deep" aria-hidden="true">{i + 1}</span>
            <h3 className="text-[1.28rem] font-semibold leading-snug">{s.title}</h3>
            <p className="text-ink-soft">{s.body}</p>
            <Link href={s.href} className="inline-flex min-h-11 items-center font-semibold text-calm-deep underline decoration-bronze/60 underline-offset-4">التفاصيل ←</Link>
          </li>
        ))}
      </ol>
    </Wrap>
  );
}

/* 5 — عن الشيخة */
export function About() {
  return (
    <Wrap id="about" tone="sand">
      <div className="grid items-center gap-12 md:grid-cols-[.8fr_1.4fr] md:gap-16">
        <Portrait alt={about.imageAlt} />
        <div>
          <H2>{about.title}</H2>
          <div className="mt-6 space-y-4 text-[1.1rem] text-ink-soft">
            {about.paragraphs.map((p) => <p key={p}>{p}</p>)}
          </div>
          <ul className="mt-7 grid gap-2 border-t border-line pt-5">
            {about.facts.map((f) => (
              <li key={f} className="flex items-center gap-2 font-medium">
                <CheckIcon className="size-5 shrink-0 text-calm" aria-hidden="true" />{f}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Wrap>
  );
}

/* 6 — كيف تتم الجلسة */
export function Method() {
  return (
    <Wrap id="method">
      <div className="max-w-2xl">
        <H2>{method.title}</H2>
        <p className="mt-5 text-ink-soft">{method.lead}</p>
      </div>
      <ol className="mt-10 max-w-3xl border-t border-line">
        {method.steps.map((s, i) => (
          <li key={s.title} className="grid gap-4 border-b border-line py-7 md:grid-cols-[3rem_1fr]">
            <span className="text-[1.4rem] font-semibold text-bronze-deep" aria-hidden="true">{i + 1}</span>
            <div>
              <h3 className="text-[1.25rem] font-semibold">{s.title}</h3>
              <p className="mt-2 text-ink-soft">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </Wrap>
  );
}

/* 7 — المبادئ */
export function Principles() {
  return (
    <Wrap tone="deep">
      <div className="max-w-2xl">
        <H2>{principles.title}</H2>
        <p className="mt-5 text-ink-soft">{principles.lead}</p>
      </div>
      <div className="mt-10 grid gap-10 md:grid-cols-2 md:gap-16">
        <div className="border-t border-ink/25 pt-6">
          <h3 className="text-[1.25rem] font-semibold text-calm-deep">{principles.does.title}</h3>
          <ul className="mt-5 space-y-3">
            {principles.does.items.map((t) => (
              <li key={t} className="flex gap-3"><CheckIcon className="mt-1.5 size-5 shrink-0 text-calm" aria-hidden="true" />{t}</li>
            ))}
          </ul>
        </div>
        <div className="border-t border-ink/25 pt-6">
          <h3 className="text-[1.25rem] font-semibold text-danger">{principles.doesnt.title}</h3>
          <ul className="mt-5 space-y-3">
            {principles.doesnt.items.map((t) => (
              <li key={t} className="flex gap-3"><XMarkIcon className="mt-1.5 size-5 shrink-0 text-danger" aria-hidden="true" />{t}</li>
            ))}
          </ul>
        </div>
      </div>
    </Wrap>
  );
}

/* 8 — الخصوصية */
export function Privacy() {
  return (
    <Wrap>
      <div className="grid gap-10 md:grid-cols-[.9fr_1.5fr] md:gap-16">
        <div>
          <LockClosedIcon className="mb-5 size-9 text-bronze-deep" aria-hidden="true" />
          <H2>{privacy.title}</H2>
          <p className="mt-5 text-ink-soft">{privacy.lead}</p>
        </div>
        <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {privacy.items.map((t) => (
            <li key={t} className="flex gap-3 border-t border-line pt-4"><CheckIcon className="mt-1.5 size-5 shrink-0 text-calm" aria-hidden="true" />{t}</li>
          ))}
        </ul>
      </div>
    </Wrap>
  );
}

/* 9 — المحادثة */
export function AssistantIntro() {
  return (
    <Wrap tone="sand">
      <div className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr] md:gap-16">
        <div>
          <H2>{assistant.title}</H2>
          <p className="mt-5 text-[1.1rem] text-ink-soft">{assistant.body}</p>
          <ul className="mt-6 space-y-3">
            {assistant.points.map((t) => (
              <li key={t} className="flex gap-3"><ChatBubbleLeftRightIcon className="mt-1.5 size-5 shrink-0 text-calm" aria-hidden="true" />{t}</li>
            ))}
          </ul>
          <div className="mt-8"><ChatButton label={assistant.cta} source="assistant_section" className="!bg-ink !text-paper hover:!bg-bronze-deep" /></div>
        </div>
        <div className="soft-lift border-t border-line bg-paper p-6 md:p-7" aria-label="مثال على المحادثة">
          <div className="mb-5 flex items-center gap-3 border-b border-line pb-4">
            <div className="grid size-11 place-items-center rounded-full bg-ink font-semibold text-paper">ج</div>
            <div className="leading-tight"><p className="font-semibold">جواهر</p><p className="text-sm text-ink-soft">أسمعكِ الآن</p></div>
          </div>
          <div className="space-y-4 text-[1rem]">
            <p className="w-fit max-w-[88%] rounded-2xl rounded-ss-sm bg-sand px-4 py-3">هلا وغلا، قولي لي شو اللي مضايقكِ وأنا سامعتكِ.</p>
            <p className="ms-auto w-fit max-w-[88%] rounded-2xl rounded-se-sm bg-ink px-4 py-3 text-paper">أحس إن حياتي متعطّلة من سنة.</p>
            <p className="w-fit max-w-[88%] rounded-2xl rounded-ss-sm bg-sand px-4 py-3">آه والله.. خليني أفهم أولاً وش اللي تغيّر بالسنة هذي، ولا يهمكِ تكتبين بلهجتكِ.</p>
          </div>
        </div>
      </div>
    </Wrap>
  );
}

/* 10 — الأسئلة الشائعة */
export function Faq() {
  return (
    <Wrap id="faq">
      <div className="mx-auto max-w-3xl">
        <H2>{faq.title}</H2>
        <div className="mt-8 border-y border-line">
          {faq.items.map((f) => (
            <details key={f.q} className="group border-b border-line py-1 last:border-b-0">
              <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-4 text-[1.12rem] font-semibold [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDownIcon className="size-5 shrink-0 text-bronze-deep transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="pb-5 pe-8 text-ink-soft">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </Wrap>
  );
}

/* 11 — تجهيز الرسالة */
export function Prepare() {
  return (
    <Wrap tone="sand">
      <div className="grid gap-10 md:grid-cols-[.9fr_1.5fr] md:gap-16">
        <div>
          <PencilSquareIcon className="mb-5 size-9 text-bronze-deep" aria-hidden="true" />
          <H2>{prepare.title}</H2>
          <p className="mt-5 text-ink-soft">{prepare.lead}</p>
        </div>
        <div>
          <ol className="border-t border-line">
            {prepare.items.map((t, i) => (
              <li key={t} className="flex gap-4 border-b border-line py-4">
                <span className="font-semibold text-bronze-deep">{i + 1}</span>{t}
              </li>
            ))}
          </ol>
          <p className="mt-5 flex gap-2 text-[0.98rem] text-ink-soft"><ShieldExclamationIcon className="mt-1 size-5 shrink-0" aria-hidden="true" />{prepare.note}</p>
        </div>
      </div>
    </Wrap>
  );
}

/* 12 — الدعوة الختامية */
export function FinalCta() {
  return (
    <Wrap tone="deep">
      <div className="mx-auto max-w-2xl text-center">
        <H2>{finalCta.title}</H2>
        <p className="mt-5 text-[1.1rem] text-ink-soft">{finalCta.body}</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <WhatsAppButton label={finalCta.primary} source="final_cta" />
          <ChatButton label={finalCta.secondary} source="final_cta" />
        </div>
      </div>
    </Wrap>
  );
}

/* 13 — التذييل */
export function Footer() {
  return (
    <footer className="bg-ink pb-28 pt-12 text-paper/85 md:pb-12">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div className="flex flex-col gap-6 border-b border-paper/15 pb-8 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-[1.3rem] font-semibold text-paper">{brand.name}</p>
            <p className="mt-1 text-paper/70">{brand.tagline}</p>
          </div>
          <nav aria-label="روابط التذييل" className="flex flex-wrap gap-x-6 gap-y-2">
            {nav.map((n) => <a key={n.href} href={n.href} className="inline-flex min-h-11 items-center px-2.5 hover:text-paper">{n.label}</a>)}
            <a href="/privacy" className="inline-flex min-h-11 items-center px-2.5 hover:text-paper">سياسة الخصوصية</a>
          </nav>
        </div>
        <p className="mt-8 max-w-3xl text-[0.95rem] leading-[1.9] text-paper/70">{footer.disclaimer}</p>
        <p className="mt-6 text-[0.9rem] text-paper/55">© {new Date().getFullYear()} {brand.name}. {footer.rights}.</p>
      </div>
    </footer>
  );
}
