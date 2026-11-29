# سجل العيوب والمراجع المكسورة — design-system-engineer — JW

- التاريخ: 2026-11-29 · رأس `main`: `651412f` · DEL-20261129-37 · CASE-20261129-010
- الأوامر والمنهج في `docs/audit/brand.md`. لم يُصلَّح شيء. الدرجات مقترحة وتُعتمد من design-lead.

## P0

لا يوجد ضمن نطاق البراند.

## P1

| # | العيب | الدليل |
|---|---|---|
| DS-01 | حدود بألوان خلافاً لقاعدة المالك «حدود محايدة فقط»: 19 ورود `border/ring` برونزية وخضراء وحمراء، وحلقة focus خضراء عامة. معالجة الحلقة يجب أن تحفظ وضوح focus | `frontend/src/components/admin/ui.tsx:64,100,130` · `components/site/SectionsBar.tsx:10,15` · `components/site/AssistantCard.tsx:41` · `components/chat/ChatPanel.tsx:176,211` · `app/globals.css:37` (القائمة في brand.md §5) |

## P2

| # | العيب | الدليل |
|---|---|---|
| DS-02 | لا مصدر واحد للبراند: لا `brand/`، والقيم موزّعة بين `@theme` وTSX وSVG وPWA والباكند (BR-1 إلى BR-4، ولا حراسة آلية) | `frontend/src/app/globals.css:3-17` · `admin/manifest.webmanifest/route.ts:16-17` · `backend/app/Http/Controllers/Public/ConfigController.php:21` |
| DS-03 | قيم شبه مطابقة ومتضاربة مع الـtokens، وأسطح بلا token | `components/admin/trend-chart.tsx:26,27,34,38` · `app/admin/whatsapp/page.tsx:23` · `components/admin/ui.tsx:64,100,122,123,160` |
| DS-04 | favicon الموقع هو شعار Next.js الافتراضي | `frontend/src/app/favicon.ico` (sha1 `9bd95591…`) |
| DS-05 | الشعار نص داخل SVG بلا مسارات ويُحمَّل عبر `<img>`، فلا يصله خط الصفحة ويعتمد على خطوط الجهاز. استنتاج من سلوك المتصفح، لم يُختبر بصرياً | `frontend/public/brand/logo.svg:1` · `components/site/Sections.tsx:46` |
| DS-06 | الشعار نائب، والصورة مؤقتة وملكيتها غير مؤكدة بنص المشروع | `frontend/PRODUCT.md` (Brand Commitments) · `components/site/Sections.tsx:33` |
| DS-07 | `bronze` على `paper` = 4.43، أقل من 4.5 (AA للنص العادي). يوجد 10 أسطر `text-bronze`؛ لم يُحدَّد أيها نص وأيها أيقونة | `app/admin/login/page.tsx:25` · `components/admin/shell.tsx:124,193,195` · `components/admin/ui.tsx:149` |
| DS-08 | صفحة التوثيق تحمّل CSS و JS من `unpkg.com` وقت التشغيل (جزء F-10، و§6.3 يطلب إزالته) | `curl -sk https://jw.local/docs` |
| DS-09 | `/` في الباكند يعرض قالب Laravel الافتراضي (186 hex و249 دالة لونية ليست من براند JW). يؤكد F-11 من جهة الملف | `backend/routes/web.php:6` · `backend/resources/views/welcome.blade.php` |

## P3

| # | العيب | الدليل |
|---|---|---|
| DS-10 | مرجع مكسور: `npm run perf` يشير إلى `../scripts/perf.mjs` ولا يوجد `scripts/` في المستودع | `frontend/package.json:10` · `git ls-files \| grep -c '^scripts/'` = 0 |
| DS-11 | `README` قالب `create-next-app` ويذكر خط Geist خلاف الواقع | `frontend/README.md:21` |
| DS-12 | `backend/public/favicon.ico` فارغ (0 بايت) | `wc -c` |
| DS-13 | أصول بلا مستهلك: `portrait-placeholder.svg` و`file/globe/next/vercel/window.svg` | `git grep` على أسمائها في `frontend/src` و`backend/app` |
| DS-14 | الوزن 300 يُحمَّل للوحة ولا استعمال ظاهراً له | `frontend/src/app/admin/layout.tsx:8` |
| DS-15 | أعلام الدول من `flagcdn.com` وقت التشغيل | `frontend/src/lib/countries.ts:10` |
| DS-16 | إعداد Scalar الخامل يشير إلى `jsdelivr` و`proxy.scalar.com`؛ يلزم ضبطه قبل اعتماد Scalar (D2) | `backend/config/scramble.php:96,98` |

## F-14 (جزء JW)

**مؤكد بتوضيح.** البراند موزّع ومكرر القيم عبر عدة ملفات، والرقم «نحو 37» يطابق 37 ورود hex في `frontend/src`. منها 12 تعريفات token و25 خارج التعريف، ويضاف 4 `rgba`. لا ملفات خطوط أو شعارات مكررة (0 مكررات sha1)، فالتكرار في القيم لا في الملفات.

## F-09 (ملاحظة)

خارج نطاق هذا الجرد؛ لم يُفحص.

## أسئلة المالك

1. هل يوجد شعار نهائي بملفه الأصلي؟ الحالي نائب.
2. هل الصورة الحالية مملوكة ومعتمدة، أم تُستبدل؟
3. هل «محايد» في الحدود يشمل البيج الدافئ (`#d9cfc0`)؟
4. هل يُستثنى مؤشر التركيز (focus) من قاعدة الحدود، أم يصبح داكناً محايداً؟

## ما لم يُفحص

انظر `docs/audit/brand.md`. لا اختبار بصري ولا تشغيل ولا بناء.
