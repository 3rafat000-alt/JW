<?php

namespace App\Support;

/**
 * تأجيل عمل جانبي (تنبيه، كتابة ورقة) إلى ما بعد إرسال الرد.
 * داخل مهمة تعمل أصلاً بعد الاستجابة (مثل معالجة رسائل واتساب) ينفَّذ العمل فوراً، لأن ما يُسجَّل
 * لـ terminating من داخل مرحلة الإنهاء لا يُنفَّذ أبداً.
 */
final class Deferred
{
    private static int $background = 0;

    /** يُحاط به العمل الذي يجري أصلاً بعد الاستجابة. */
    public static function background(callable $work): void
    {
        self::$background++;
        try {
            $work();
        } finally {
            self::$background--;
        }
    }

    public static function run(callable $fn): void
    {
        if (self::$background > 0) {
            $fn();

            return;
        }
        // مرة واحدة فقط: callbacks الإنهاء قد تُعاد في الاختبارات متعددة الطلبات على التطبيق نفسه.
        $done = false;
        app()->terminating(function () use ($fn, &$done) {
            if (! $done) {
                $done = true;
                $fn();
            }
        });
    }
}
