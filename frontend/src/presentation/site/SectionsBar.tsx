import Link from "next/link";
import { landings } from "@/content/services";

/** شريط أبواب المجلس الأفقي (يُمرَّر بالإصبع): كل صفحات الخدمات بضغطة، مع تمييز الصفحة الحالية. */
export default function SectionsBar({ current }: { current?: string }) {
  return (
    <nav aria-label="أبواب المجلس" className="border-b border-line bg-ivory">
      <ul className="jw-shell jw-scroll-x flex gap-2 overflow-x-auto py-3">
        <li className="shrink-0">
          <Link
            href="/s"
            aria-current={!current ? "page" : undefined}
            className={`flex min-h-11 items-center rounded-full border px-4 text-[0.93rem] font-semibold transition-colors ${
              !current ? "border-[#E50046] bg-[#E50046] text-white" : "border-bronze/60 text-bronze-deep hover:bg-sand"
            }`}
          >
            كل الأقسام
          </Link>
        </li>
        {landings.map((l) => (
          <li key={l.slug} className="shrink-0">
            <Link
              href={`/s/${l.slug}`}
              aria-current={current === l.slug ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-full border px-4 text-[0.93rem] font-medium transition-colors ${
                current === l.slug ? "border-[#E50046] bg-[#E50046] text-white" : "border-line text-ink-soft hover:border-bronze/60 hover:bg-sand"
              }`}
            >
              {l.eyebrow}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
