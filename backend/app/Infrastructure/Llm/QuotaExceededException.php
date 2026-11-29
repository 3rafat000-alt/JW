<?php

namespace App\Infrastructure\Llm;

use RuntimeException;

/** انتهى حدّ الطلبات اليومي للنماذج المجانية في OpenRouter؛ لا فائدة من إعادة المحاولة قبل التجديد. */
class QuotaExceededException extends RuntimeException
{
    public function __construct(public readonly int $resetsAt)
    {
        parent::__construct('انتهى حدّ الطلبات اليومي للنماذج المجانية.');
    }
}
