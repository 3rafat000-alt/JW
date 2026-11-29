<?php

use App\Application\Notification\OwnerAlerts;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// التدريب اليومي: يحلّل محادثات الأمس ويحدّث أسلوب المساعد (04:30 فجراً بتوقيت الخادم).
Schedule::command('jw:learn')->dailyAt('04:30')->withoutOverlapping()->onOneServer();

// التدريب العميق (يقرأ كل المحادثات على دفعات): يلتقط ما وضعته المالكة في الطابور بزر «تدريب الآن».
Schedule::command('jw:learn-deep')->everyMinute()->withoutOverlapping(180)->runInBackground();

// تنبيه المالكة على من لم تردّ عليها 60 ثانية (يفحص كل 10 ثوانٍ).
Schedule::call(fn () => app(OwnerAlerts::class)->sendDueUnanswered())->name('owner-unanswered-alerts')->everyTenSeconds()->withoutOverlapping(1);

// أتمتة بلا تدخل: مزامنة الورقة ذاتية الإصلاح كل 5 دقائق، وفحص صحة كل نصف ساعة.
Schedule::command('jw:sheets-sync')->everyFiveMinutes()->withoutOverlapping(10)->runInBackground();
Schedule::command('jw:health')->everyThirtyMinutes()->withoutOverlapping(10);
