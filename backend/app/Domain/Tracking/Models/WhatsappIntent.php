<?php

namespace App\Domain\Tracking\Models;

use Illuminate\Database\Eloquent\Model;

/** نية انتقال إلى واتساب من جلسة موقع معيّنة (للربط الخفي مع أول رسالة واردة). */
class WhatsappIntent extends Model
{
    public $timestamps = false;

    protected $guarded = [];

    protected $casts = [
        'geo_lat' => 'float',
        'geo_lng' => 'float',
        'claimed_at' => 'datetime',
        'created_at' => 'datetime',
    ];
}
