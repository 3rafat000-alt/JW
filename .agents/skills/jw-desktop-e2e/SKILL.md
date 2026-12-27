---
name: jw-desktop-e2e
description: |
  استخدمها لتشغيل تجربة سيناريو كاملة لموقع «مجلس نهلى الخاص» (jw.zanjour.com) عبر
  متصفح حقيقي + تطبيق واتساب على سطح المكتب: الصفحة العامة ← أمينة/الدردشة ← نية واتساب
  الخفية ← أول رسالة واتساب ← تنبيه المالكة ← ظهور الزبونة في لوحة الإدارة.
  تعتمد على CursorTouch/Windows-MCP للتحكم بتطبيقات ويندوز (MIT) وعلى أداة المتصفح
  للجزء الويب. للاختبار على رقم اختبار منفصل فقط.
metadata:
  version: "1.0.0"
  tools: "CursorTouch/Windows-MCP (MIT) · Playwright/CDP browser automation · Laravel artisan tinker"
---

# تجربة السيناريو الكامل — JW Desktop E2E

## متى تُستخدم؟
- عند التحقق من رحلة الزائرة من الموقع حتى أول رسالة واتساب وتنبيه المالكة ولوحة الإدارة.
- عند تغيير في نصوص/واجهة الموقع، أو مباشر/أمينة، أو نية واتساب، أو تنبيهات المالكة.
- لا تُستخدم على أرقام الزبونات الحقيقيات ولا لقراءة محادثات غير اختبارية.

## حدود الأمان (إلزامية)
1. **رقم اختبار منفصل** للزبونة — لا رقم المالكة `+963967211672` ولا رقم الجسر `+212787474293`.
2. **Windows-MCP غير معزولة**: شغّلها بسياسة `strict` وبـ `ANONYMIZED_TELEMETRY=false`، ولا تشغّل أوامر على ملفات/سجلّات النظام خارج نطاق الاختبار.
3. لا تكتب كلمة مرور الإدارة في أي ملف أو تقرير؛ تُقرأ من بيئة الجلسة فقط.
4. لا تعيد تشغيل جسر واتساب ولا تفصليه أثناء الاختبار.
5. التحقق من قاعدة الإنتاج **قراءة فقط**؛ أي صفوف اختبار تُنشأ تُحذف بعد توثيقها.
6. أماكن العمل: `C:\Users\es3dlll\JW\repo\JW-main`، الخادم عبر SSH alias `MyTailscaleServer`، الجذر `/opt/jw-docker`.

## الأدوات
- **التحكم بالدسكتوب**: `windows-mcp` (Python 3.14+ عبر `uv tool install windows-mcp`).
  - تشغيل: `uvx windows-mcp serve --control --control-policy strict`
  - العزل الموصى به: Windows Sandbox أو VM.
  - عناصر Windows الأساسية: `Snapshot` (UI Automation)، `Screenshot`، `Click`، `Type`، `Scroll`، `Shortcut`، `App`، `PowerShell`، `Clipboard`، `Wait`.
- **الويب**: أداة المتصفح (فتح، ضغط، كتابة، قراءة DOM/الشبكة، لقطة شاشة) — حتمية وأفضل من الإحداثيات.
- **الشبكة والخادم**: أوامر PowerShell لطلبات API، و`docker exec jwd-api-1 php artisan tinker` للقراءة فقط.

## مسار السيناريو
1. **قبل البدء**: تأكدي من `/api/public/config` (رقم واتساب + connected) ومن عدم وجود بيانات اختبار سابقة.
2. **الموقع (متصفح)**:
   - افتحي `https://jw.zanjour.com/` وتحقق من الثيم الفاتح والعنوان وعدم وجود تمرير أفقي عند 1440 و390.
   - افتحي نافذة «قبل ما نبدأ» وتحقق من نصّها، حقلي الجنسية والجنس، والسماح بالموقع (استخدمي سماح المتصفح للاختبار).
   - افتحي محادثة أمينة، أرسلي رسالة، تحققي من الرد، والتقطي `session_token`/`visitor_id` من التخزين والشبكة.
   - اضغطي زر واتساب وتحققي من طلب `POST /api/public/whatsapp-intent` (status 200).
3. **تطبيق واتساب (Windows-MCP)**:
   - افتحي تطبيق واتساب Desktop، خذي `Snapshot` + `Screenshot`.
   - افتحي محادثة رقم الاختبار/المالكة وأرسلي أول رسالة من رقم الزبونة التجريبي.
   - خذي لقطة شاشة بعد وصول ردّ أمينة/المالكة.
4. **التحقق من الخادم (قراءة فقط)**:
   - `whatsapp_intents`: وجود صف جديد غير مستعمل ثم `claimed_at` بعد وصول الرسالة.
   - `tracking_events`: أحداث `geolocation` (و`nationality`/`gender` إن وُجدت)، `whatsapp_click`، `whatsapp_received`.
   - `conversions`: نوع `whatsapp_conversation` للجلسة.
   - `conversations`: تحوّل القناة إلى `whatsapp` وربط `contact_phone`.
   - `/api/admin/conversations/{id}`: ظهور `profile.nationality` و`profile.gender` إن أُدخلتا.
5. **تنبيه المالكة**: تحققي من رسالة الواتساب الواصلة لرقم المالكة وفيها الاسم والرقم والمرجع والرسالة والموقع ورابط Google Earth والمسار والمصدر.
6. **التنظيف**: احذفي صفوف الاختبار (conversation/messages/tracking_events/conversions/whatsapp_intents) ثم تحققي من الفهارس.

## استعلامات قراءة جاهزة
```bash
ssh MyTailscaleServer "docker exec jwd-api-1 php artisan tinker --execute='...'"
```
- آخر المحادثات: `App\Domain\Conversation\Models\Conversation::latest()->take(5)->get(['id','ref_code','channel','contact_phone','lead_stage','agent_stage'])`
- آخر النوايا: `App\Domain\Tracking\Models\WhatsappIntent::latest()->take(5)->get()`
- آخر أحداث التتبع: `App\Domain\Tracking\Models\TrackingEvent::latest()->take(10)->get(['id','event','params'])`

## مخرجات التقرير
- قائمة الخطوات المنفّذة بالترتيب.
- لقطات شاشة في: `C:\Users\es3dlll\AppData\Local\Temp\opencode\`
- طلبات الشبكة الحاسمة مع أكواد الاستجابة.
- نتائج قاعدة البيانات قبل/بعد (بدون بيانات شخصية حقيقية).
- أي فشل ونسبته للسبب الجذري، وأي خطوة لم تُتحقق.
