# جرد البراند — JW (المرحلة 0)

- التاريخ: 2026-11-29 · رأس `main` المفحوص: `651412f` · الفرع: `agent/design-system-engineer/CASE-20261129-010`
- Delegation: DEL-20261129-37 · Case: CASE-20261129-010 · Owner-Request: CASE-20261129-006 · الصنف: A و B
- الحالة: `READY_FOR_REVIEW`. جرد فقط: لا تصميم ولا مولّد ولا إصلاح.

## الأوامر الحرفية

تُشغَّل من جذر الـworktree.

```bash
git ls-files brand | wc -l                      # 0
git ls-files -- '*.woff' '*.woff2' '*.ttf' '*.otf' '*.eot' | wc -l          # 0
git ls-files -- '*.png' '*.jpg' '*.jpeg' '*.webp' '*.gif' '*.svg' '*.ico' | wc -l   # 14
git ls-files -z -- '*.png' '*.jpg' '*.jpeg' '*.webp' '*.gif' '*.svg' '*.ico' | xargs -0 sha1sum | awk '{print $1}' | sort | uniq -d | wc -l   # 0
# hex ومرات الدوال اللونية: السكربت في الملحق
python3 -I count.py
# hex في الواجهة خارج تعريف @theme
git grep -h -o -E '#[0-9a-fA-F]{3,8}\b' HEAD -- frontend/src ':(exclude)frontend/src/app/globals.css' | wc -l   # 25
# قيم عشوائية داخل أصناف Tailwind (12)
git grep -h -o -E '(bg|text|border|ring|outline|divide|from|via|to|fill|stroke|shadow|accent|caret|decoration|placeholder)(-[trblxyse])?-\[(#|rgb|hsl|oklch)' HEAD -- frontend/src | wc -l
# ألوان Tailwind الافتراضية: ذات الصبغة (0) ثم white/black (35)
git grep -h -o -E '\b(bg|text|border|ring|outline|divide|from|via|to|fill|stroke)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3}' HEAD -- frontend/src | wc -l
git grep -h -o -E "(^|[\"' \`:!])(bg|text)-(white|black)(/[0-9]+)?" HEAD -- frontend/src | wc -l
# حدود بصبغة لونية (19)
git grep -h -o -E "(^|[\"' \`:!])(border|ring|outline|divide)(-[trblxyse])?-(bronze|calm|danger)(-deep|-wash)?(/[0-9]+)?" HEAD -- frontend/src | wc -l
# حدود محايدة دافئة (112)
git grep -h -o -E "(^|[\"' \`:!])(border|ring|outline|divide)(-[trblxyse])?-(line|ink|paper|sand|sand-deep)(/[0-9]+)?" HEAD -- frontend/src | wc -l
# الخطوط والأوزان
git grep -n -E 'font-family|next/font|--font' HEAD -- frontend/src frontend/public backend/resources ':(exclude)backend/resources/views/welcome.blade.php'
git grep -h -o -E '\bfont-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)\b' HEAD -- frontend/src | sort | uniq -c
# الأصول الخارجية
git grep -n -E 'flagcdn|jsdelivr|unpkg|fonts\.(googleapis|gstatic|bunny)|next/font|googletagmanager|proxy\.scalar' HEAD -- frontend/src backend/config backend/resources
curl -sk https://jw.local/docs | grep -o -E '(src|href)="https?://[^"]+'
```

## 1) مصادر البراند ومن يستهلكها

لا يوجد `brand/` في الجذر (مطابق لـ§6.3). المصدر موزّع كالتالي.

| المصدر | المحتوى | المستهلك |
|---|---|---|
| `frontend/src/app/globals.css:3-17` (`@theme`) | 12 لوناً و`--font-sans` | أصناف Tailwind في الموقع واللوحة |
| `frontend/src/app/globals.css:20-65` | نسيج الخلفية، focus، scrollbar، `.thread`، `.display`، `.soft-lift`، حركة `unfold` | عام |
| `frontend/src/app/layout.tsx:5-19` | IBM Plex Sans Arabic، العنوان، `themeColor` | كل التطبيق |
| `frontend/src/app/admin/layout.tsx:6-21` | أوزان 300 و700، أيقونات اللوحة، `themeColor` | `/admin` |
| `frontend/src/app/admin/manifest.webmanifest/route.ts:5-23` | الاسم، `background_color`، `theme_color`، الأيقونات | PWA اللوحة |
| `frontend/src/app/admin/sw.js/route.ts` | عنوان الإشعار، `icon`، `badge` | إشعارات الدفع |
| `frontend/src/content/site.ts:1-4` | `brand.name` و`brand.tagline` | صفحات الموقع |
| ألوان مكتوبة في TSX | `trend-chart.tsx:26-38`، `ui.tsx:64-160`، `admin/whatsapp/page.tsx:23` وغيرها | اللوحة |
| `frontend/public/brand/` | `logo.svg`، `portrait.jpg`، `portrait-placeholder.svg` | `logo.svg`: `Sections.tsx:46` و`(site)/s/page.tsx:24` و`(site)/s/[slug]/page.tsx:37`. `portrait.jpg`: `Sections.tsx:33`. الأخير بلا مستهلك |
| `backend/app/Http/Controllers/Public/ConfigController.php:21` | الاسم مكتوباً | API الإعدادات العامة |
| `backend/app/Domain/Assistant/Models/AssistantSetting.php:22` | الاسم الافتراضي | المساعدة |
| `backend/app/Application/Assistant/{Voice,PromptBuilder}.php` | الهوية اللفظية (الصوت واللهجة) | المساعدة؛ ليست tokens بصرية |
| `backend/resources/views/welcome.blade.php`، `backend/resources/css/app.css` | قالب Laravel الافتراضي (ليس براند JW) | `routes/web.php:6` على `/` |
| `frontend/PRODUCT.md` (Brand Commitments) | التزامات الهوية: فاتحة، محايدة، 60/30/10، IBM Plex، Heroicons | مرجع نصي |
| `whatsapp-bridge/src` | لا ألوان ولا اسم البراند (الأمر أعلاه فارغ) | لا شيء |

## 2) الأصول والخطوط الملفية

- ملفات خطوط متتبَّعة: 0. صور وأيقونات: 14. مكررات sha1: 0 (مطابق لـ§9.1).
- الشعار: `frontend/public/brand/logo.svg` (285 بايت، عنصر `<text>` لا مسارات). `PRODUCT.md` يصفه بأنه نائب.
- الأيقونات: `frontend/public/admin-icons/{badge-72,icon-192,icon-512,maskable-512}.png`. لا ملف أصل ولا مولّد لها في المستودع.
- `frontend/src/app/favicon.ico` (15086 بايت): شعار Next.js الافتراضي، ظهر ذلك بالمعاينة بعد تحويله محلياً إلى PNG.
- `backend/public/favicon.ico`: حجمه 0 بايت.
- مخلفات القالب: `frontend/public/{file,globe,next,vercel,window}.svg`، بلا مستهلك في `frontend/src`.
- أيقونات الواجهة من `@heroicons/react` (تبعية npm).

الأصول المحمَّلة من خارج:

| الأصل | الموضع | وقت التحميل |
|---|---|---|
| Google Fonts عبر `next/font/google` | `layout.tsx:2`، `admin/layout.tsx:2` | عند البناء أو `next dev` (استضافة ذاتية حسب سلوك Next الموثّق؛ لم يُتحقق منه هنا) |
| `flagcdn.com` | `frontend/src/lib/countries.ts:10`، يستهلكه `LiveVisitors.tsx:10` | وقت التشغيل في متصفح المدير |
| `unpkg.com/@stoplight/elements@8.4.2` (CSS و JS) | صفحة `https://jw.local/docs` (200؛ و`http` يعيد 308) | وقت التشغيل |
| Google Tag Manager | `SiteProvider.tsx:81-82` | وقت التشغيل بشرط `gtm && consentReady` |
| `cdn.jsdelivr.net` و`proxy.scalar.com` | `backend/config/scramble.php:96-98` | إعداد خامل: `renderer` = `elements` (السطر 75) |

## 3) الألوان المكتوبة

التعريفات: النطاق `git` على `HEAD` مع استثناء `vendor`، `node_modules`، `.next`، `build`، `dist`، ملفات القفل، وملفات الأسرار (القائمة في الملحق)؛ الثنائيات تُستبعد بـ`-I`. «المصدر» = كود `frontend/src` و`backend/{app,config,routes,database,bootstrap,resources}` و`whatsapp-bridge/src`. «الأصول» = `*/public`. «خارج المصدر» (خارج الكود) = ما عداهما، مثل `backend/.claude` و`backend/.agents` والوثائق. هذا تعريف طبقات، ويختلف عن «خارج مصدر البراند» المبيَّن بعد الجدول.

| الطبقة | hex: ورود / فريد / ملفات | دوال rgb/oklab وغيرها: ورود / فريد / ملفات |
|---|---|---|
| `frontend/src` | 37 / 22 / 11 | 4 / 4 / 2 |
| `backend` (كله `welcome.blade.php`) | 186 / 39 / 1 | 249 / 245 / 1 |
| `whatsapp-bridge/src` | 0 | 0 |
| الأصول `frontend/public` | 11 / 6 / 7 | 0 |
| خارج الكود (ملفا `SKILL.md`) | 0 | 2 / 1 / 2 |
| المجموع | 234 / 63 / 19 | 255 / 250 / 5 |

- خارج مصدر البراند الفعلي (`@theme`) داخل `frontend/src`: 25 ورود hex (12 قيمة فريدة) خارج `globals.css`. ورود `globals.css` الـ12 هي تعريفات الـ12 token. ويضاف 4 ورود `rgba`: `globals.css:25,26,57` و`LiveVisitors.tsx:10`.
- القيم الفريدة الـ12 خارج التعريف: `#2b2620 #2f5d50 #5b5348 #8a6a4b #d3c6af #ddd3c2 #e3d9c8 #efe3d3 #f6e6e2 #f7efe4 #fcfaf6 #ffffff`.
- قيم عشوائية داخل أصناف Tailwind: 12 (`bg-[#f6e6e2]` 7، `bg-[#efe3d3]` 2، `bg-[#f7efe4]` 2، `accent-[#2f5d50]` 1).
- ألوان Tailwind الافتراضية ذات الصبغة: 0. أصناف `bg/text` بـ`white`: 35 (منفصلة عن الأرقام أعلاه).
- الفرق عن §3/§9.1 («نحو 37»): الرقم يطابق ورود hex في `frontend/src` بالضبط، وهو يشمل 12 تعريف token، ولا يشمل `welcome.blade.php` ولا الأصول ولا `rgba`.
- حدود الدقة: مطابقة نصية. لا تلتقط الألوان المسماة (`white` كقيمة CSS، `currentColor`) ولا ما يأتي من قاعدة البيانات أو من تبعيات. وقد تلتقط معرّفاً سداسياً ليس لوناً (روجعت ورود `frontend/src` من قائمة الأسطر ولم يظهر منها ذلك؛ `welcome.blade.php` لم يُراجَع سطراً سطراً).

## 4) الخطوط

| العائلة | الأوزان المحمَّلة | موضع التعريف |
|---|---|---|
| IBM Plex Sans Arabic (`arabic`, `latin`) | 400, 500, 600 | `frontend/src/app/layout.tsx:5-11`، متغير `--font-plex` |
| العائلة نفسها للوحة | 300, 700 (`preload: false`) | `frontend/src/app/admin/layout.tsx:6-11` |
| `--font-sans` | سلسلة بدائل `system-ui, sans-serif` | `frontend/src/app/globals.css:16` |
| الاسم مكتوباً داخل SVG | 600 | `frontend/public/brand/logo.svg:1` |
| Instrument Sans (قالب Laravel) | لا تحميل في هذا الملف | `backend/resources/css/app.css:7` |

الاستعمال في `frontend/src`: `font-semibold` 92، `font-medium` 66، `font-normal` 3، `font-bold` 2 (`DateRangePicker.tsx:58`، `shell.tsx:111`). لم يظهر استعمال للوزن 300.

## 5) الحدود الملوّنة

القاعدة: حدود محايدة فقط.

**مؤكدة (صبغة برونزية أو خضراء أو حمراء): 19 ورود في `frontend/src`، يضاف إليها حلقة focus العامة.**

| file:line | العينة |
|---|---|
| `components/admin/ui.tsx:64` | `border-calm/30`، `border-danger/30` |
| `components/admin/ui.tsx:100` | `border-danger/30` |
| `components/admin/ui.tsx:130` | `focus:border-bronze`، `ring-bronze/30` |
| `components/admin/shell.tsx:154` | `border-calm/30`، `border-bronze/40` |
| `components/chat/ChatPanel.tsx:176,211` | `border-bronze/40`، `border-calm/40` |
| `components/site/SectionsBar.tsx:10,15` | `border-bronze/60`، `border-calm` |
| `components/site/AssistantCard.tsx:41` | `border-bronze` |
| `app/admin/ads/page.tsx:72` | `!border-bronze/40` |
| `app/admin/conversations/page.tsx:102,210,222` | `border-calm`، `border-bronze` |
| `app/admin/{assistant/page.tsx:39,knowledge/page.tsx:54,conversions/SheetsConnect.tsx:78}` | `border-calm/25`، `border-calm`، `border-bronze/40` |
| `app/globals.css:37` | `outline: 3px solid var(--color-calm-deep)` (خارج الـ19) |

المسارات أعلاه نسبية إلى `frontend/src/`.

**مرشَّحة (تحتاج قرار design-lead):**
- 112 ورود `border/ring/divide` على `line`، `ink`، `paper`، `sand`. أكثرها `border-line` (`#d9cfc0`)، وهو رمادي دافئ مائل إلى البيج.
- `app/globals.css:42`: حد شريط التمرير `2px solid var(--color-sand)`.
- `LiveVisitors.tsx:10`: حلقة بـ`shadow` لونها `rgba(43,38,32,0.15)` (داكن محايد تقريباً).

لم يُفحص بالعين ما إذا كان صنف `border` بلا لون يرث `currentColor` ملوّناً في كل الحالات.

## 6) القيم المتضاربة

| الدور | قيمة `@theme` | قيمة مخالفة | الموضع |
|---|---|---|---|
| ink | `#26231f` | `#2b2620` (و`rgba(43,38,32)`) | `logo.svg:1`، `admin/whatsapp/page.tsx:23`، `LiveVisitors.tsx:10` |
| ink-soft | `#5a5349` | `#5b5348` | `trend-chart.tsx:27,34` |
| bronze | `#8d704b` | `#8a6a4b` | `trend-chart.tsx:38` |
| line | `#d9cfc0` | `#ddd3c2` | `trend-chart.tsx:26` |
| سطح تحذير/برونز خفيف | لا token | `#f7efe4` و`#efe3d3` | `ads/page.tsx:72`، `ui.tsx:122` وغيرها |
| سطح خطر خفيف | لا token | `#f6e6e2` | `ui.tsx:64,100,123,160` وغيرها |
| أعمدة الرسم | لا token | `#e3d9c8` و`#d3c6af` | `trend-chart.tsx:33` |
| `theme_color` | الموقع `#fcfaf6` | اللوحة `#2f5d50` | `layout.tsx:19` مقابل `admin/layout.tsx:21` (قد يكون مقصوداً) |
| اسم اللوحة | — | «مساحة جواهر» / «لوحة جواهر» | `admin/layout.tsx:15`، `sw.js/route.ts` |

تباين محسوب بمعادلة WCAG (ليس فحص واجهة): `ink/paper` 15.0، `ink-soft/paper` 7.28، `ink-soft/sand` 6.51، `bronze-deep/paper` 6.51، `calm/paper` 7.19، `bronze/paper` 4.43.

## الفرق عن §3 / §9.1

| البند | §3/§9.1 | المقاس |
|---|---|---|
| ألوان مكتوبة | نحو 37 | 37 hex في `frontend/src`؛ التفصيل في §3 أعلاه |
| نسخ مكررة من الخطوط والشعارات | 0 | 0 |
| `brand/` | غير موجود (§6.3) | غير موجود |

## ما لم يُفحص

- `NOT_TESTED`: العرض البصري، اللقطات، RTL، التباين الفعلي على الشاشة، ظهور الخط داخل `logo.svg`، شبكة المتصفح (الخطوط المستضافة ذاتياً)، البناء.
- `NOT_CONNECTED`: Playwright.
- لم تُقرأ تبعيات (`vendor`، `node_modules`)، ولا قاعدة البيانات، ولا ملفات الأسرار، ولا ملفات غير متتبَّعة.
- لا يوجد Flutter ولا mobile في JW.

## الملحق: count.py

```python
import sys,re,subprocess,collections
EX=['.']+[':(exclude)'+p for p in '**/vendor/** **/node_modules/** **/.next/** **/build/** **/dist/** **/package-lock.json **/composer.lock **/.env* **/db-root.env **/.pg_password **/*.pem **/*.jks **/*key.properties backend/secrets/** whatsapp-bridge/auth*'.split()]
RX={'hex':r'(?<![&0-9A-Za-z/-])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9A-Za-z_-])',
    'func':r'(?<![0-9A-Za-z-])(?:rgba?|hsla?|hwb|oklab|oklch|lab|lch)\([^)]*\)'}
def layer(f):
    if f.startswith('frontend/src/'): return '1 src frontend'
    if f.startswith('whatsapp-bridge/src/'): return '1 src bridge'
    if re.match(r'backend/(app|config|routes|database|bootstrap|resources)/',f): return '1 src backend'
    if f.startswith(('frontend/public/','backend/public/')): return '2 public assets'
    return '3 outside source'
files=subprocess.check_output(['git','grep','-I','-l','-z','-E',r'#[0-9a-fA-F]{3}|(rgb|hsl|hwb|lab|lch)a?\(','HEAD','--']+EX).decode().split('\0')
files=[f.split(':',1)[1] for f in files if f]
for kind,p in RX.items():
    rx=re.compile(p);occ=collections.Counter();u=collections.defaultdict(set);fs=collections.defaultdict(collections.Counter)
    for f in files:
        t=subprocess.check_output(['git','show','HEAD:'+f]).decode('utf-8','replace')
        for m in rx.findall(t):
            k=layer(f);occ[k]+=1;u[k].add(m.lower().replace(' ',''));fs[k][f]+=1
    print('=====',kind)
    for k in sorted(occ):
        print(k,'occ=%d unique=%d files=%d'%(occ[k],len(u[k]),len(fs[k])))
        for f,c in fs[k].most_common(): print('    %4d %s'%(c,f))
    print('TOTAL occ=%d unique=%d files=%d'%(sum(occ.values()),len(set().union(*u.values())),sum(map(len,fs.values()))))
```
