<?php

namespace App\Domain\Ads\Models;

use Illuminate\Database\Eloquent\Model;

class AdsProposal extends Model
{
    public const KINDS = ['negative', 'promotion', 'pause_keyword', 'budget', 'advice'];

    protected $guarded = [];

    protected $casts = ['detail' => 'array', 'decided_at' => 'datetime', 'applied_at' => 'datetime'];
}
