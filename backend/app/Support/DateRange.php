<?php

namespace App\Support;

use Carbon\Carbon;
use Carbon\CarbonTimeZone;
use Illuminate\Http\Request;

/**
 * نطاق تاريخ من/إلى (Y-m-d) بتوقيت حساب المالكة (jw.timezone_offset) يُحوَّل إلى حدود UTC للاستعلام.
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
        $from = (string) $r->query('from');
        $to = (string) $r->query('to');
        if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $from) || ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $to)) {
            return null;
        }

        return self::make($from, $to);
    }

    public static function make(string $from, string $to): ?self
    {
        try {
            $tz = self::timezone();
            $f = Carbon::createFromFormat('Y-m-d', $from, $tz)->startOfDay();
            $t = Carbon::createFromFormat('Y-m-d', $to, $tz)->endOfDay();
        } catch (\Throwable) {
            return null;
        }
        if ($f->gt($t) || $f->diffInDays($t) >= self::MAX_DAYS) {
            return null;
        }

        return new self($f->copy()->utc(), $t->copy()->utc());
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
