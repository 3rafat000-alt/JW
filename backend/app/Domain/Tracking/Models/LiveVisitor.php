<?php

namespace App\Domain\Tracking\Models;

use Illuminate\Database\Eloquent\Model;

/** زائر حيّ للموقع: معرّف جلسة عشوائي + البلد فقط، بلا IP ولا بيانات شخصية. */
class LiveVisitor extends Model
{
    public $timestamps = false;

    protected $guarded = [];

    protected $casts = [
        'is_ads' => 'boolean',
        'first_seen_at' => 'datetime',
        'last_seen_at' => 'datetime',
        'geo_lat' => 'float',
        'geo_lng' => 'float',
        'geo_at' => 'datetime',
    ];
}
