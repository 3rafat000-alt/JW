<?php

namespace App\Infrastructure\Llm;

use Illuminate\Contracts\Cache\Repository;
use Illuminate\Support\Facades\Cache;

/**
 * Hard daily ceiling (UTC day) on requests to the paid AI provider, every path and every fallback attempt
 * included. 0 (the default) means the AI is off. It counts requests, not money: keep a credit limit on the
 * provider key as well. The counter lives in the database cache store, so the web app and the scheduler
 * share it and a restart or a file cache clear does not reset it. If it cannot be read, no request is made.
 */
class AiBudget
{
    public static function cap(): int
    {
        return max(0, (int) config('jw.ai.daily_call_cap', 0));
    }

    public static function remaining(): int
    {
        return self::cap() === 0 ? 0 : max(0, self::cap() - (int) self::store()->get(self::key(), 0));
    }

    public static function assertAvailable(): void
    {
        if (self::remaining() < 1) {
            throw new SpendCapException(self::cap());
        }
    }

    /** Reserves one request before it is sent: a failed or timed out request still counts. */
    public static function consume(): void
    {
        self::assertAvailable();
        $store = self::store();
        $store->add(self::key(), 0, 172800);
        $used = $store->increment(self::key());
        if (! is_int($used) || $used > self::cap()) {
            throw new SpendCapException(self::cap());
        }
    }

    private static function key(): string
    {
        return 'jw:ai_calls:'.gmdate('Y-m-d', now()->getTimestamp());
    }

    private static function store(): Repository
    {
        return Cache::store('database');
    }
}
