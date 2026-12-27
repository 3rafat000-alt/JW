<?php

namespace App\Support;

use Carbon\Carbon;
use Carbon\CarbonTimeZone;
use Illuminate\Http\Request;

/**
 * نطاق زمني من/إلى بتوقيت حساب المالكة (jw.timezone_offset) يُحوَّل إلى حدود UTC للاستعلام.
 * يقبل:
 *  - تاريخًا باليوم (Y-m-d) — من بداية اليوم حتى نهايته،
 *  - أو وقتاً كاملاً بصيغة ISO (مثل 2026-12-27T09:00:00.000Z) لدعم «آخر ساعة» و«آخر 12 ساعة».
 * الأقصى 366 يوماً. إن لم يُرسَل النطاق أو كان غير صالح يعيد null.
 */
final class DateRange
{
    public const MAX_DAYS = 366;

    public function __construct(public readonly Carbon $from, public readonly Carbon $to) {}

    public static function timezone(): CarbonTimeZone
    {
        $o = (string) config('jw.timezone_offset', '+0000');
        $o = preg_match('/^([+-]\d{2}):?(\d{2})$/', $o, $m) ? $m[1].':'.$m[2] : '+00:00';

        return new CarbonTimeZone($o);
    }

    public static function fromRequest(Request $r): ?self
    {
        $from = trim((string) $r->query('from'));
        $to = trim((string) $r->query('to'));
        if ($from === '' || $to === '') {
            return null;
        }

        return self::fromStrings($from, $to);
    }

    /** @deprecated استخدم fromRequest؛ تُقبل نفس الصيغ (تاريخ يوم أو ISO datetime). */
    public static function make(string $from, string $to): ?self
    {
        return self::fromStrings($from, $to);
    }

    private static function fromStrings(string $from, string $to): ?self
    {
        $f = self::parseBoundary($from, false);
        $t = self::parseBoundary($to, true);
        if (! $f || ! $t) {
            return null;
        }
        if ($f->gt($t) || $f->diffInDays($t) > self::MAX_DAYS) {
            return null;
        }

        return new self($f->copy()->utc(), $t->copy()->utc());
    }

    private static function parseBoundary(string $value, bool $endOfDay): ?Carbon
    {
        $tz = self::timezone();
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
            try {
                $c = Carbon::createFromFormat('Y-m-d', $value, $tz);
            } catch (\Throwable) {
                return null;
            }

            return $endOfDay ? $c->endOfDay() : $c->startOfDay();
        }
        try {
            // الوقت الكامل (Z أو ±hh:mm) يُقرأ كما هو ثم يُحوَّل لـUTC عند التخزين.
            return Carbon::parse($value, $tz);
        } catch (\Throwable) {
            return null;
        }
    }

    /** آخر N ساعة تنتهي الآن. */
    public static function lastHours(int $hours): self
    {
        $hours = min(self::MAX_DAYS * 24, max(1, $hours));
        $now = now('UTC');

        return new self($now->copy()->subHours($hours), $now);
    }

    /** آخر N يوماً تنتهي اليوم (بتوقيت المالكة). */
    public static function lastDays(int $days): self
    {
        $days = min(self::MAX_DAYS - 1, max(1, $days));
        $tz = self::timezone();

        return new self(now($tz)->subDays($days - 1)->startOfDay()->utc(), now($tz)->endOfDay()->utc());
    }

    /** عدد الأيام (بتوقيت المالكة) التي يغطيها النطاق. */
    public function days(): int
    {
        $tz = self::timezone();

        return (int) $this->from->copy()->setTimezone($tz)->startOfDay()->diffInDays($this->to->copy()->setTimezone($tz)->startOfDay()) + 1;
    }
}
