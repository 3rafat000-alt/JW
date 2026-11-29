<?php

namespace App\Domain\Learning\Models;

use Illuminate\Database\Eloquent\Model;

/** سجل جلسة التدريب اليومي: ماذا رأى، وماذا طبّق من قواعد أسلوب. */
class LearningLog extends Model
{
    protected $guarded = [];

    protected $casts = [
        'run_date' => 'date',
        'applied_rules' => 'array',
        'suggested_knowledge' => 'array',
    ];
}
