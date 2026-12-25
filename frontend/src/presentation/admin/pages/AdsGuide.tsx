import { Card } from "@/presentation/admin/primitives";

const ACTIONS = [
  { name: "accept_whatsapp", goal: "عميل محتمل (Lead)", count: "واحد", value: "بلا قيمة", role: "ثانوي" },
  { name: "one_payment", goal: "شراء (Purchase)", count: "واحد", value: "قيمة مختلفة لكل تحويل", role: "رئيسي" },
  { name: "money_all", goal: "شراء (Purchase)", count: "واحد", value: "قيمة مختلفة لكل تحويل", role: "ثانوي" },
];

const PITFALLS: [string, string][] = [
  ["Conversion before click", "وقت التحويل أسبق من وقت النقرة: تأكدي أن توقيت الأوقات في ملف Ads (+03:00) هو توقيت حساب Google Ads نفسه."],
  ["اسم التحويل غير موجود", "الاسم في الملف يجب أن يطابق الإجراء حرفياً (حروف صغيرة وشرطة سفلية)."],
  ["نقرة أقدم من 90 يوماً", "Google يرفض النقرات الأقدم من 90 يوماً؛ لا يُكتب مثلها في ملف Ads أصلاً."],
  ["فشل الاستيراد كله", "لا تضيفي أعمدة أو تغيّري العناوين في ملف Ads؛ القالب خمسة أعمدة بالضبط."],
];

/** الخطوات الدقيقة لربط ملف Ads باستيراد Google Ads المجدول. تُنفَّذ مرة واحدة ثم يعمل كل شيء تلقائياً. */
export default function AdsGuide() {
  return (
    <Card className="mb-6">
      <h2 className="font-semibold">الخطوة 2 · ربط Google Ads (مرة واحدة ثم تلقائي)</h2>
      <p className="mt-1 text-[14px] leading-6 text-ink-soft">
        بعد الربط: العميلة تضغط واتساب ← يُسجَّل التحويل ← يُكتب في ملف Ads خلال ثوانٍ ← يستورده Google Ads بالجدولة ← تتعلّم المزايدة من الإحالات الناجحة. أسماء القوائم في Google Ads قد تختلف قليلاً بحسب واجهة حسابكِ.
      </p>

      <ol className="mt-4 list-decimal space-y-5 ps-6 text-[15px] leading-7 marker:font-semibold marker:text-bronze">
        <li>
          <p>
            <b>أنشئي ثلاثة إجراءات تحويل</b> بهذه الأسماء حرفياً: الأهداف ← التحويلات ← ملخص ← «+ إجراء تحويل جديد» ← «استيراد» ← «أنظمة أخرى للتتبع أو إدارة علاقات العملاء» ← «تتبّع التحويلات من النقرات».
          </p>
          <div className="mt-2 overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[34rem] text-[14px]">
              <thead>
                <tr className="border-b border-line bg-sand/50 text-[13px] text-ink-soft">
                  <th className="px-3 py-2 text-start font-medium">اسم الإجراء</th>
                  <th className="px-3 py-2 text-start font-medium">الهدف</th>
                  <th className="px-3 py-2 text-start font-medium">العدّ</th>
                  <th className="px-3 py-2 text-start font-medium">القيمة</th>
                  <th className="px-3 py-2 text-start font-medium">الدور</th>
                </tr>
              </thead>
              <tbody>
                {ACTIONS.map((a) => (
                  <tr key={a.name} className="border-b border-line/70 last:border-0">
                    <td className="px-3 py-2"><code dir="ltr" className="rounded bg-sand px-1.5 py-0.5 font-medium">{a.name}</code></td>
                    <td className="px-3 py-2">{a.goal}</td>
                    <td className="px-3 py-2">{a.count}</td>
                    <td className="px-3 py-2">{a.value}</td>
                    <td className="px-3 py-2 font-medium">{a.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[13px] leading-6 text-ink-soft">
            نافذة النقر: 90 يوماً. اجعلي <span dir="ltr">one_payment</span> وحده الرئيسي للمزايدة بالقيمة، و<span dir="ltr">money_all</span> للمتابعة فقط، كي لا تُحسب القيمة مرتين لنفس الدفعة. <span dir="ltr">send_whatsapp</span> (ضغطة الزر) يصل مباشرة عبر وسم GTM ولا يدخل ملف Ads.
          </p>
        </li>
        <li>
          <p>
            <b>اربطي ملف Ads بجدولة:</b> الأهداف ← التحويلات ← <span dir="ltr">Uploads</span> ← <span dir="ltr">Schedules</span> ← «+» ← المصدر <b dir="ltr">Google Sheets</b> ← اختاري ملف <span dir="ltr">JW-Ads</span> (أو ملفكِ الذي فيه تبويب Ads) ← التكرار «كل ساعة» أو «يومياً» ← حفظ.
          </p>
          <p className="mt-1 text-[13px] leading-6 text-ink-soft">
            لا تشغّلي الجدولة قبل أن يحتوي التبويب على صف عناوين وإحالة واحدة على الأقل. صف العناوين يُكتب تلقائياً عند «حفظ واختبار الاتصال»، والإحالات تُكتب مع أول عميلة قادمة من إعلان.
          </p>
        </li>
        <li>
          <p>
            <b>تحققي بعد أول تشغيل:</b> <span dir="ltr">Uploads ← Schedules</span> ثم سجل التشغيل: الحالة «ناجح». تظهر التحويلات في عمود «كل التحويلات» خلال ساعات (قد تصل إلى 24 ساعة). فإن فشل صف فسترين سببه هناك.
          </p>
        </li>
        <li>
          <p>
            <b>دعي المزايدة تتعلم:</b> مع تراكم عدد كافٍ من <span dir="ltr">one_payment</span> (قاعدة عامة: نحو 30 تحويلاً خلال 30 يوماً) غيّري هدف الحملة إلى «تعظيم قيمة التحويل». قبل ذلك استعملي «تعظيم التحويلات» مع <span dir="ltr">accept_whatsapp</span> ثانوياً للمراقبة. هذا ما يجعل Google يجلب أشخاصاً يشبهون عميلاتكِ الفعليات.
          </p>
        </li>
      </ol>

      <div className="mt-5 rounded-xl bg-sand/60 p-3.5">
        <p className="mb-2 text-[14px] font-semibold">إن ظهر خطأ في الاستيراد</p>
        <ul className="space-y-1.5 text-[14px] leading-6">
          {PITFALLS.map(([t, d]) => (
            <li key={t}><b>{t}:</b> {d}</li>
          ))}
        </ul>
      </div>
      <p className="mt-3 text-[13px] leading-6 text-ink-soft">قوائم العملاء (Customer Match) لم تُبنَ بعد؛ التعلّم الحالي يأتي من تحويلات النقرات بالمعرّف (GCLID) فقط.</p>
    </Card>
  );
}
