<?php

namespace App\Domain\Tracking\Models;

use Illuminate\Database\Eloquent\Model;

class TrackingEvent extends Model
{
    public $timestamps = false;

    protected $guarded = [];

    protected $casts = ['params' => 'array', 'attribution' => 'array', 'created_at' => 'datetime'];
}
