<?php

namespace App\Infrastructure\Llm;

use RuntimeException;

/** مزوّد النموذج حدّ الطلبات مؤقتاً؛ تُعاد المحاولة تلقائياً بعد الوقت المحدّد (resetsAt). */
class QuotaExceededException extends RuntimeException
{
    public function __construct(public readonly int $resetsAt)
    {
        parent::__construct('تعذّر الاتصال بمزوّد النموذج مؤقتاً بسبب حدّ الطلبات؛ ستُعاد المحاولة تلقائياً.');
    }
}
