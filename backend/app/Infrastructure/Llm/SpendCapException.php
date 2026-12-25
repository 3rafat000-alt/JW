<?php

namespace App\Infrastructure\Llm;

/** The app's own daily AI ceiling is reached, or the AI is off (cap 0). Nothing was sent; do not retry today. */
class SpendCapException extends QuotaExceededException
{
    public function __construct(public readonly int $cap)
    {
        parent::__construct((int) strtotime('tomorrow 00:00 UTC'));
        $this->message = $cap === 0
            ? 'المساعدة الآلية المدفوعة مطفأة (JW_AI_DAILY_CALL_CAP=0).'
            : "بلغ سقف طلبات المساعدة الآلية اليومي ($cap).";
    }
}
