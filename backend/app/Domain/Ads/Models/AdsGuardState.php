<?php

namespace App\Domain\Ads\Models;

use Illuminate\Database\Eloquent\Model;

class AdsGuardState extends Model
{
    protected $guarded = [];

    protected $casts = [
        'disconnected_since' => 'datetime',
        'last_run_at' => 'datetime',
        'last_action_at' => 'datetime',
    ];
}
