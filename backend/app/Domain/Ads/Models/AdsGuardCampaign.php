<?php

namespace App\Domain\Ads\Models;

use Illuminate\Database\Eloquent\Model;

class AdsGuardCampaign extends Model
{
    protected $guarded = [];

    protected $casts = [
        'paused_at' => 'datetime',
        'resumed_at' => 'datetime',
    ];
}
