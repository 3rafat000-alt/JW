import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/content/site";

export const metadata: Metadata = {
  title: "خصوصيتكِ أولاً | جواهر آل بندر",
  description: "كيف نحفظ كلامكِ ومحادثاتكِ في موقع جواهر آل بندر: سرّية،وضوح، وحقّكِ في الحذف في أي وقت.",
  robots: { index: true, follow: true },
};

const sections: { title: string; body: string[] }[] = [
  {
    title: "مع من تتحدثين هنا",
    body: [
      "في الموقع تتكلّمين معي بصوت جواهر. إن سألتِني بصراحة عن طبيعتي أقول لكِ بصدق إني مساعدة آلية (ذكاء اصطناعي) أعمل مع الشيخة جواهر آل بندر، وما أدّعي إني إنسانة. ومتى ما حبّيتِ نكمل بخصوصية على واتساب مع الشيخة مباشرة.",
    ],
  },
  {
    title: "ما الذي نجمعه",
    body: [
      "ما تكتبينه لنا في المحادثة، والاسم ورقم الهاتف إن شاركتِهما عند التواصل عبر واتساب.",
      "بيانات تقنية بسيطة عن الزيارة (الصفحة، وتمرير الصفحة، والنقر على أزرار التواصل).",
      "عدّاد الزوار الحاليين: معرّف عشوائي لتبويب المتصفح (لا يرتبط بشخص) وبلد الزيارة فقط، دون حفظ عنوان IP.",
      "إن وافقتِ فقط: معرّف نقرة الإعلان (Google Ads) ومصدر الحملة، لنعرف أي إعلان أوصلكِ ونحسّن عرضه لأشخاص يشبهونكِ في اهتمامهم.",
    ],
  },
  {
    title: "لماذا نستعملها",
    body: [
      "للرد عليكِ ومتابعة طلبكِ وحجز استشارتكِ.",
      "لتحسين جودة الردود والخدمة.",
      "لقياس فعالية الإعلانات، وذلك بموافقتكِ فقط.",
    ],
  },
  {
    title: "معالجة الذكاء الاصطناعي",
    body: [
      "تُرسَل رسائل المحادثة إلى مزوّد خدمة نماذج الذكاء الاصطناعي لتوليد الرد، ولا نطلب منكِ أي بيانات بنكية أو كلمات مرور في المحادثة. لا تشاركي معلومات حساسة لا ترغبين بمشاركتها.",
    ],
  },
  {
    title: "ملفات الارتباط وأدوات Google",
    body: [
      "لا تُفعَّل أدوات القياس الإعلانية (Google Tag Manager وما يتبعها) بمعناها الكامل إلا بعد موافقتكِ من الشريط الظاهر عند أول زيارة. يمكنكِ الرفض ومتابعة الموقع كاملاً بما فيه المحادثة.",
      "قراركِ يُحفظ في متصفحكِ، ويمكنكِ تغييره بمسح بيانات الموقع من المتصفح.",
    ],
  },
  {
    title: "حقوقكِ",
    body: [
      "يمكنكِ طلب الاطلاع على محادثتكِ أو حذفها في أي وقت بمراسلتنا على واتساب مع ذكر رقم استشارتكِ المرجعي (JW-XXXXXX).",
      "لا نبيع بياناتكِ ولا نشاركها مع أي جهة غير ما ذُكر أعلاه لأداء الخدمة.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12 md:px-8 md:py-16">
      <Link href="/" className="inline-flex min-h-11 items-center text-[0.95rem] font-semibold text-calm-deep hover:underline">← العودة إلى الموقع</Link>
      <div className="thread mb-8 mt-6" aria-hidden="true" />
      <h1 className="display text-[2.2rem] md:text-[2.8rem]">خصوصيتكِ أولاً</h1>
      <p className="mt-2 text-ink-soft">{brand.name}</p>
      <div className="mt-10 space-y-9">
        {sections.map((s) => (
          <section key={s.title} className="border-t border-line pt-6">
            <h2 className="text-[1.3rem] font-semibold">{s.title}</h2>
            <ul className="mt-3 space-y-2.5 text-[1.05rem] leading-[1.9] text-ink-soft">
              {s.body.map((b) => <li key={b}>{b}</li>)}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-10 text-[0.9rem] text-ink-soft/80">آخر تحديث: نوفمبر 2026.</p>
    </main>
  );
}
