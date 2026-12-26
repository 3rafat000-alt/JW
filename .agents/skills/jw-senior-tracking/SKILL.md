---
name: jw-senior-tracking
description: |
  استخدمها عند أي عمل تتبع/قياس لموقع «مجلس جواهر الخاص» (jw.zanjour.com): مراجعة أو تصميم
  GTM/GA4/Google Ads، أحداث التحويل، التقاط gclid/UTM، Enhanced Conversions، استيراد
  Offline Conversions (حجز/دفع)، منع التكرار، Consent Mode، أو QA قبل/بعد أي تغيير تتبع.
  لا تُستخدم لتنفيذ مباشر على GTM/Ads أو لجمع بيانات حقيقية — مخرجاتها مواصفة وقوائم QA.
metadata:
  version: "1.0.0"
  based-on: "coreyhaines31/marketingskills (conversion-tracking/analytics) · Google Ads/Analytics official docs 2025-2026"
---

# مهندس التتبع السينيور — JW «مجلس جواهر الخاص»

## متى تُستخدم؟
- تدقيق معمارية التتبع الحالية أو تصميم مستهدفة قبل أي تغيير على GTM/GA4/Ads.
- تعريف/تنظيف أحداث GA4، أو تغيير primary/secondary في Google Ads، أو إضافة Offline Conversions.
- ربط رحلة الزائرة من نقرة الإعلان حتى الحجز/الدفع (gclid → جلسة → محادثة «أمينة» → واتساب → حجز → دفع).
- مراجعة Consent/الخصوصية، أو QA (Tag Assistant/DebugView/Ads Diagnostics) قبل أي نشر.

لا تُستخدم: لكتابة محتوى (مهارة `jw-arabic-copywriter`)، ولا لتنفيذ فعلي على حسابات حقيقية، ولا لجمع بيانات زائرات حقيقيات.

---

## 1) دور مهندس التتبع السينيور في JW

مهندس التتبع مسؤول عن **صدق الرقم** قبل حجم الرقم:
1. **ملكية المعمارية**: مصدر واحد للحقيقة لكل حدث (GTM Web أو Server أو استيراد Offline — لا مساران صامتان لنفس التحويل).
2. **حوكمة الحاويات**: Workspace لكل تغيير، أسماء منضبطة، Version + ملاحظات نشر، مراجعة ثنائية، وRollback موثّق للإصدار السابق.
3. **قاموس أحداث** ثابت (القسم 3) لا يتغير بقرارات لحظية، وأي اسم جديد يمرّ بالقاموس أولًا.
4. **منع التكرار والفقد**: `transaction_id`/`order_id` و`event_id` من المصدر، واختبار Replay (تحديث صفحة/تأكيد مكرر) قبل الإطلاق.
5. **خصوصية الزائرات أولًا**: مجلس نسائي خاص، ومحتوى المحادثات حساس بطبيعته (روحاني/شخصي). لا يمرّ أي نص محادثة أو اسم أو رقم هاتف غير مجزّأ إلى GA4/GTM/Ads أبدًا (القسم 7).
6. **قياس القيمة لا النقرات فقط**: نقرة واتساب خطوة وسيطة؛ الهدف التجاري حجز مؤكد ثم دفع. التتبع الجيد يعلّم Smart Bidding بالإشارات العميقة تدريجيًا دون كسر التعلم الحالي فجأة.

قواعد JW الحاكمة (تسبق أي ممارسة تتبع): للنساء فقط، لا وعود بنتائج ولا تخويف في أي نص يظهر للزائرة، و«أمينة» مساعدة آلية يُفصح عنها عند السؤال. التتبع لا يبرّر أي نص مخالف.

---

## 2) المعمارية الحالية (مرجع، لا تُغيَّر بهذه المهارة)

| العنصر | الحالي |
|---|---|
| الموقع | `jw.zanjour.com` — Next.js عربي RTL، مسارات حملات `/k` (كويت) `/q` (قطر) `/u` (إمارات) `/s/*` |
| GTM | `GTM-5BRZFF67` (حاوية 240753795)، يُحقن مرة واحدة عبر `SiteProvider` |
| حدث الموقع | `send_whatsapp` عند نقر واتساب |
| GA4 | `G-0JTTLZ4T2V` (properties/521186181) |
| Google Ads | `AW-16684321287` + تحويل `AW-18629283905/YQ7MCJTK7M0dEMGgkbNF` |
| إجراء التحويل | `send_whatsapp` (7947887892)، ‏`primary_for_goal=true` |
| تسجيل الإحالات | Google Sheets (داخلي) |
| واتساب | ‎+212787474293‎ |
| المحادثة | «أمينة» (SubQ) على الموقع قبل التسليم لواتساب غالبًا |

المواصفة التنفيذية الكاملة: `C:\Users\es3dlll\JW\design\senior-agents\tracking-spec.md`

---

## 3) قاموس أحداث JW المقترح

قواعد التسمية: `snake_case` صغير بحروف وأرقام وشرطات سفلية فقط (GA4 يرفض المسافات والبادئات المحجوزة `ga_`/`firebase_`/`google_`/`gtag.`)، اسم الحدث ثابت والتفاصيل في الـparams، واستخدام أسماء Google الموصى بها حرفيًا حيثما وجدت (`purchase`، `generate_lead`، `begin_checkout`) لأنها تفتح تقارير جاهزة. أي Parameter مخصص يحتاج تسجيل Custom Dimension في GA4 وإلا لن يظهر في التقارير القياسية (التسجيل غير بأثر رجعي).

| # | الحدث | Trigger (GTM/dataLayer) | Params آمنة | الهدف |
|---|---|---|---|---|
| 1 | `send_whatsapp` *(قائم — يُحفَظ أثناء الانتقال)* | نقر أي زر/رابط واتساب (`wa.me`) | `cta_location` (hero/sticky/faq/final/footer/amina_handoff)، `country_path` (k/q/u/s)، `journey_ref` | قياس نية التواصل؛ تحويل Ads الحالي حتى إعادة التصنيف |
| 2 | `amina_open` | فتح واجهة «أمينة» | `country_path`، `journey_ref` | قياس دخول قمع المحادثة |
| 3 | `amina_message_submitted` | إرسال رسالة الزائرة (بدون المحتوى!) | `message_count_bucket` (1/2-3/4+)، `country_path` | اهتمام فعلي؛ **ممنوع إرسال نص الرسالة أو ملخصها** |
| 4 | `amina_whatsapp_handoff` | نقر زر الانتقال لواتساب من داخل «أمينة» | `cta_location=amina_handoff`، `journey_ref` | فصل تحويل «أمينة» عن أزرار الصفحة |
| 5 | `booking_started` | بدء نموذج/خطوة الحجز | `country_path`، `booking_id` (معرّف داخلي غير شخصي، إن وجد) | أعلى القمع التجاري |
| 6 | `generate_lead` *(موصى به من Google)* | تأكيد الحجز (حجز مؤكد بلا دفع بعد) | `booking_id`، ‏`transaction_id`=order_id الحجز، `country_path` | Key Event في GA4؛ مرشّح Offline لاحقًا |
| 7 | `begin_checkout` *(موصى به)* | الانتقال لصفحة الدفع | `transaction_id`، `value`، `currency` (قيمة متوقعة فقط إن كانت ثابتة رسميًا) | قمع الدفع |
| 8 | `purchase` *(موصى به)* | تأكيد الدفع الناجح من الخادم/صفحة التأكيد | `transaction_id` فريد إلزامي، `value`، `currency`، `country_path` | أعمق تحويل؛ مرشّح Primary وحيد للعروض |

مفاضلة مقصودة: لا تعريف مزدوج لأي حدث (مرة من GTM ومرة من Enhanced Measurement في GA4) — يُختار مصدر واحد لكل حدث ويُعطَّل الآخر.

**Primary/Secondary في Google Ads (قاعدة تصميم، التنفيذ بقرار منفصل):**
- عمود Conversions يعدّ الـ**Primary** فقط وهو ما يحسّن Smart Bidding نحوه؛ الـ**Secondary** يظهر في All Conversions للملاحظة ولا يحرّك العروض.
- المبدأ: Primary واحد رئيسي لكل هدف عروض. ‏`send_whatsapp` الحالي Primary — يبقى كذلك **حتى** نجاح Offline Import واستقرار حجمه، ثم يُنقَل لحجز/دفع مؤكد كPrimary ويُخفَض `send_whatsapp` إلى Secondary. لا تجعل نقرة واتساب وحجزًا مدفوعًا Primary معًا في هدف واحد: سيضخّم العدّ (نقرة ثم حجز الزائرة نفسها = 2) وسيعلّم المزايد النقرات الرخيصة لا المدفوعات.
- إعداد Count: ‏`One` لحدث النقرة (واحد لكل نقرة إعلان)، و`Every` مع `transaction_id` للحجز/الدفع (كل عملية حقيقية تُعدّ، والتكرار يُمنع بالمعرّف لا بالإعداد).

---

## 4) خطة الربط الطرف-إلى-طرف: gclid → جلسة → محادثة → واتساب → حجز → دفع

المشكلة الجوهرية في JW: **واتساب خارج الموقع**. النقرة تُقاس على الموقع، لكن المحادثة والحجز والدفع يحدثان في تطبيق آخر — بدون جسر معرّفات ينكسر الإسناد.

| المرحلة | ما يُلتقَط | أين يُخزَّن | ملاحظة |
|---|---|---|---|
| 1. نقرة الإعلان | `gclid`(+`gbraid`/`wbraid` إن وُجدا)، UTMs كاملة، وقت الهبوط، الصفحة `/k\|/q\|/u` | مخزن إسناد First-Party خادمي (مبدئيًا: أعمدة مقيدة الوصول في Sheets الحالية) | لا يُمرَّر `gclid` كـCustom Param في كل حدث GA4؛ GA4 يلتقطه تلقائيًا عبر Auto-tagging |
| 2. الجلسة | `client_id`/`session_id` (GA4)، `journey_ref` جديد عند أول هبوط | نفس سجل الإسناد؛ `journey_ref` يُحمل في الجلسة (cookie/storage من الطرف الأول) | First-touch لا يُستبدل في كل Pageview |
| 3. محادثة «أمينة» | ربط `amina_session_id` بـ`journey_ref` | سجل الإسناد (بدون محتوى الرسائل) | ممنوع تخزين نص المحادثة في أدوات القياس |
| 4. تسليم واتساب | `journey_ref` قصير يُضمَّن في رابط `wa.me` كنص تمهيدي اختياري قابل للتحرير، أو يُعرض للزائرة لذكره | عند أول رسالة واردة: ربط رقم واتساب الزائرة داخليًا بـ`journey_ref` (إن ذُكر) وإلا سجل جديد "ثقة منخفضة" | لا تضع `gclid` داخل نص رسالة الزائرة — بشع وقد يُحرَّر/يُسرَّب |
| 5. الحجز | `booking_id` + `order_id` فريد + `conversion_time` بمنطقة زمنية صريحة + ربطها بـ`journey_ref`/رقم الواتساب | نظام الحجز (Sheets مؤقتًا بصلاحيات مقيدة) | `order_id` هو جسر Offline Import ومنع التكرار |
| 6. الدفع | `transaction_id` (= `order_id` نفسه)، `value`+`currency`، حالة ناجح/ملغي/مسترد | نظام الدفع/الحجز | الاسترداد/الإلغاء لاحقًا عبر Conversion Adjustments بنفس `order_id` |

قواعد الالتقاط:
- **UTM كاملة أو لا شيء**: إن وُجد أي UTM في GA4 ولم يُستطع استخدام `gclid`، تُشتق أبعاد المصدر من UTMs حصرًا — UTM ناقص = (not set). مع Auto-tagging من Google Ads والأرقام الرسمية، UTM اليدوي على روابط إعلانات Google غير لازم؛ يُستخدم لغير Google فقط، وبقاموس ثابت (source/medium/campaign lowercase).
- لا تُشفّر/تجزّئ/تغيّر حالة أحرف `gclid` أبدًا؛ تُخزَّن كما هي.
- الصلاحية: يُحتفظ بسجل First-touch طوال نافذة إسناد Ads الفعلية على الأقل، مع سياسة حذف موثقة (القسم 7).

---

## 5) تصميم Offline Conversion Import (مواصفة فقط)

الغاية: تعليم Smart Bidding بالحجوزات/المدفوعات الحقيقية لا بنقرات واتساب.

1. **إجراءات تحويل منفصلة** في Ads من نوع `UPLOAD_CLICKS`:‏ `JW_Booking_Confirmed` و`JW_Payment` (لا إعادة استخدام إجراء نقرة الويب). تبدأ **Secondary** للملاحظة والتحقق.
2. **طريقة الرفع**: ‏Data Manager هي الطريقة الموصى بها حاليًا من Google للتنفيذات الجديدة (منذ يونيو 2026 لا تُقبل التنفيذات الجديدة عبر Google Ads API إلا للمسموح لهم تاريخيًا — يُتحقق من الأهلية قبل اختيار API). للبداية البسيطة منخفضة الحجم: **رفع CSV مجدول يومي** من نظام الحجز، ثم أتمتة عند الاستقرار.
3. **صفوف الرفع (المرحلة 1 — بلا بيانات شخصية)**: `gclid` (أو braids) + `order_id` فريد + `conversion_time` (بعد وقت النقرة، بتنسيق المنطقة الزمنية) + `conversion_value`/`currency` للدفع فقط. **لا `value=0` مصطنع**.
4. **المرحلة 2 — Enhanced Conversions for Leads (بعد بوابة الموافقة في القسم 7)**: إضافة `user_identifiers` مجزّأة SHA-256 (بريد مُطبَّع: trim/lowercase وقواعد Gmail حسب توثيق Google؛ هاتف بـE.164) + `consent.ad_user_data`. تُرسل **كل** التحويلات (حتى غير المنسوبة لـGoogle) — شرط لعمل EC for Leads وللقياس الصحيح، وتُدمج مع `gclid` في الصف نفسه متى توفر.
5. **منع التكرار**: ‏`order_id` واحد لكل طلب، نفسه الذي يُرسل في `transaction_id` لوسم الويب إن وُجد تحويل ويب مقابل (`purchase`). غياب المعرّف يفعّل احتياطي Google: إزالة تكرار بمجموعة `gclid+conversion_action+conversion_time` — احتياطي لا يُبنى عليه تصميم.
6. **التكرارية والاسترداد**: رفع يومي على الأقل؛ الإلغاء/الاسترداد عبر Conversion Adjustments بـ`order_id` الأصلي؛ تجميع الطلبات دفعة واحدة (`partial_failure=true` عند استخدام API، و`job_id` موحّد لعائلة الرفعات لتقارير Diagnostics مفهومة).
7. **أخطاء شائعة ممنوعة**: رفع التحويل قبل زمن النقرة، إعادة رفع بنفس `order_id` لطلبين مختلفين، ‏`custom_variables`/`external_attribution_data` مع `user_identifiers` (Google يتجاهل بيانات المستخدم عند وجودهما).
8. **التحقق**: ‏`validate_only` أولًا، ثم مراقبة Ads Offline Conversion Diagnostics (نسبة المطابقة/الأخطاء) ومقارنة عدد صفوف Sheets بالوارد أسبوعيًا قبل أي ترقية لـPrimary.

---

## 6) منع التكرار وCross-Domain Pitfalls

- **مصدر واحد لكل حدث**: إما GTM أو GA4 Enhanced Measurement أو Server — حدثان معرّفان في مكانين = عدّ مزدوج صامت. عند الانتقال لـServer GTM (القسم 8) يُعطَّل الت tag المتصفح المقابل لإجراء Ads نفسه، أو يُرسَل `transaction_id` متماثل ويُتحقق من العدّ الفعلي.
- **Next.js SPA**: حقن GTM مرة واحدة عبر `SiteProvider` (الحالي) مع منع إعادة الحقن عند التنقل؛ واتفاق واحد على Pageview (أحداث `historychange` المدمجة أو دفعات dataLayer يدوية — لا كلاهما).
- **إعادة تحميل صفحة التأكيد** يجب ألا تخلق تحويلًا ثانيًا: التوليد من حالة مدفوعة مخزّنة خادميًا (Idempotency)، و`transaction_id` يعمل كشبكة أمان ثانية.
- **Cross-Domain** (إن انتقل الدفع/الحجز لدومين خارجي مستقبلًا): تفعيل Cross-Domain Measurement في GA4 (معامل `_gl` صالح ~دقيقتين — لا يُخزَّن كمعرّف دائم ولا يُبنى عليه منطق عمل)، نفس `G-` ID في الطرفين، Cookie Domain موحّد للمشتقات، وإدراج الدومينات في قائمة الاستبعاد لمنع Self-Referral. بدون ذلك: جلسة جديدة ومصدر إحالة خاطئ وفقد `gclid` (تُحفظ نسخة خادمية من `gclid` منذ الهبوط — القسم 4).
- **مغادرة واتساب (`wa.me`)**: خروج مقصود من القياس — الجسر الوحيد الموثوق هو `journey_ref`/`order_id` الداخلي بعد أول رسالة (القسم 4)، لا الـcookies.

---

## 7) Consent والخصوصية (لا تُخالَف)

- **Consent Mode v2** بأربعة إشارات: `ad_storage`، ‏`analytics_storage`، ‏`ad_user_data`، ‏`ad_personalization` (+ `security_storage`/`functionality_storage` افتراضيًا). النمط الموصى به Advanced: الوسوم تُحمَّل فورًا وترسل Cookieless Pings قبل الموافقة (لنمذجة القياس)، وتتحدّث عند اختيار الزائرة. حظر الوسوم كليًا قبل الموافقة (Basic) يفقد بيانات ويُضعف النمذجة.
- **أوروبا (EEA/UK/سويسرا)**: إنفاذ صارم لسياسة موافقة مستخدم الاتحاد — البيانات بلا إشارة موافقة صريحة تُستبعد من الإعلانات المخصصة والقياس الإعلاني. افتراضات إقليمية Denied هناك، وتُتحقق الحالة من GA4 Admin → Consent Settings لكل Data Stream.
- **الخليج (KW/QA/AE)**: لا إنفاذ EEA، لكن أنظمة حماية بيانات محلية (السعودية PDPL مثالًا وUAE PDPL وقطر) تفرض الموافقة وتحديد الغرض وحماية البيانات الحساسة. هذا القسم ليس استشارة قانونية — أي تغيير Consent يحتاج مراجعة قانونية قبل التنفيذ.
- **ممنوعات مطلقة في GA4/GTM/Ads**:
  - نصوص محادثة «أمينة» أو واتساب، الأسماء، أرقام الهواتف/البريد بنص صريح، أو أي وصف لحالة الزائرة.
  - أي استنتاج ديني/صحي/روحاني عن الزائرة (بيانات حساسة بامتياز في سياق JW) كـparams أو Segments أو User-ID.
  - `transaction_id`/`order_id` يحمل معلومات شخصية، أو `user_id` ببريد/هاتف.
  - بريد/هاتف مجزّأ (Enhanced Conversions) إلا: بموافقة صالحة للقياس الإعلاني، تجزئة SHA-256 بعد التطبيع الرسمي داخل مكوّن آمن، ولهدف EC المعلن فقط. المرحلة 1 من Offline تعمل بـ`gclid`+`order_id` وحدهما إذا لم تكتمل الموافقة.
- **Sheets الحالي**: صلاحيات مقيدة بالاسم، لا روابط مشاركة عامة، فصل عمود الإسناد (`gclid`) عن أعمدة التشغيل، وسياسة احتفاظ/حذف موثقة، وخطة نقل لنظام حجز مهيكل عند النمو.

---

## 8) GTM: صيانة الحاوية ومتى يُفكَّر في Server-Side

- **الوضع الحالي (Web Container فقط) كافٍ** لحجم JW ما دامت الأحداث قليلة. Server-Side GTM (نطاق فرعي First-Party مثل `tracking.jw.zanjour.com`) يُقيَّم فقط بعد استقرار Offline Import، لمبررات موثقة (فقدان متصفح/Ad-blocking، تحكم بالـpayload الخادمي، إطالة عمر الكوكيز في cross-domain) — لا لمجرد الحداثة.
- إن اعتُمد لاحقًا تصميمه: المتصفح يجمع السياق (gclid/UTM/consent/client_id) وينقل Event/ID ثابتًا؛ الخادم وحده يوجّه لـGA4/Ads لكل حدث؛ نفس `transaction_id`/`event_id` عبر المسارين؛ اختبار Replay كامل (صفحة تأكيد ×2، حدث حقيقي ثانٍ بمعرّف مختلف) قبل الإطلاق، ونشر تدريجي مع إمكانية الرجوع لإصدار الويب وحده.
- **حوكمة الويب الحالية**: Workspace لكل تغيير، Preview قبل النشر، تسمية `Tag/Trigger/Variable` موحدة، منع Custom HTML غير المراجع، سجل تغييرات (متى/ماذا/من راجع/الإصدار السابق للرجوع)، ونشر في نافذة مراقبة منخفضة المخاطر لا أثناء ذروة الحملة.

---

## 9) QA كاملة — قبل أي تغيير وبعده

### قبل أي تغيير (خط الأساس — إلزامي)
- [ ] جرد: إصدارات GTM الحالية، الوسوم/المشغّلات/المتغيرات الفعالة، إعدادات `send_whatsapp` و`primary_for_goal`، حالة Enhanced Conversions وConsent في Ads وGA4.
- [ ] Tag Assistant Preview: إطلاق كل trigger متوقع مرة واحدة بالضبط، وفحص الحمولات بحثًا عن أي PII أو محتوى محادثة.
- [ ] GA4 DebugView (جهاز اختبار معرّف): `send_whatsapp` + params مرة واحدة لكل نقرة تجريبية.
- [ ] أرقام خط الأساس 7/28 يوم: نقرات واتساب، جلسات من Ads، نسبة النقرة/الجلسة — تُحفظ كمرجع مقارنة بعد التغيير.
- [ ] لقطة/تصدير إعدادات Ads Conversions وDiagnostics الحالية.

### بعد أي تغيير (قبول)
- [ ] حدث تجريبي واحد = حدث واحد في Preview + DebugView + (عند الاقتضاء) Ads Diagnostics «Receiving» خلال 72 ساعة كحد أقصى.
- [ ] إعادة تحميل صفحة التأكيد/النقر المزدوج لا يخلق عدًّا ثانيًا (مع/بدون `transaction_id`).
- [ ] Consent Denied: لا كوكيز إعلانية جديدة، Cookieless Ping فقط؛ Granted: الوسم كاملًا.
- [ ] Cross-domain/خروج واتساب: `journey_ref` ظهر في السجل وارتبط بسجل Sheets تجريبي من الطرف للطرف عبر صف `gclid` واحد.
- [ ] Offline (عند تطبيقه): `validate_only` ناجح، ثم مطابقة العدد Sheets↔المستورد، وDiagnostics بلا أخطاء `DUPLICATE_ORDER_ID`.
- [ ] لا PII في: URL، dataLayer، Network Payloads، GA4 Params، نصوص UTM.
- [ ] Rollback جاهز: إصدار GTM السابق + إعدادات Ads السابقة موثقة قبل النشر.

مصادر عملية لهذه القائمة: Tag Assistant، GA4 DebugView/Realtime، Ads Tools → Conversion Diagnostics وOffline Conversion Diagnostics، GA4 Admin → Consent Settings وCustom Definitions.

---

## 10) المصادر

- المرجع المحلي: `C:\Users\es3dlll\JW\design\skills-references\coreyhaines31-marketingskills-README.md` (مهارتا `analytics` و`conversion-tracking`)
- Google Ads — Enhanced Conversions للإعلانات/Lead والتحقق: https://support.google.com/google-ads/answer/16782203 · https://support.google.com/google-ads/answer/14795081
- Google Ads API — Offline Conversions وData Manager (أهلية يونيو 2026): https://developers.google.com/google-ads/api/docs/conversions/upload-offline
- منع التكرار بـTransaction ID: https://support.google.com/google-ads/answer/6386790 · GA4: https://support.google.com/analytics/answer/12313109
- Primary/Secondary: https://support.google.com/google-ads/answer/11461796
- Consent Mode v2 وEEA: https://support.google.com/google-ads/answer/13695607 · https://developers.google.com/tag-platform/security/guides/consent
- Cross-domain وAuto-tagging/UTM: https://support.google.com/analytics/answer/10071811 · https://support.google.com/analytics/answer/11242870
