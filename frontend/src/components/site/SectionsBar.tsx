import Link from "next/link";
import { landings } from "@/content/landing";

/** شريط أقسام أفقي (يُمرَّر بالإصبع): كل صفحات الخدمات بضغطة، مع تمييز الصفحة الحالية. */
export default function SectionsBar({ current }: { current?: string }) {
  return (
    <nav aria-label="أقسام الخدمات" className="border-b border-line bg-paper">
      <ul className="mx-auto flex w-full max-w-6xl gap-2 overflow-x-auto px-5 py-3 [scrollbar-width:none] md:px-8">
        <li className="shrink-0">
          <Link href="/s" className="flex min-h-11 items-center rounded-full border border-bronze/60 px-4 text-[0.95rem] font-semibold text-bronze-deep">كل الخدمات</Link>
        </li>
        {landings.map((l) => (
          <li key={l.slug} className="shrink-0">
            <Link href={`/s/${l.slug}`} aria-current={current === l.slug ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-full border px-4 text-[0.95rem] font-medium transition-colors ${current === l.slug ? "border-calm bg-calm text-white" : "border-line text-ink-soft hover:bg-sand"}`}>
              {l.eyebrow}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
