<?php

namespace App\Domain\Ads\Models;

use Illuminate\Database\Eloquent\Model;

class AdsReport extends Model
{
    protected $guarded = [];

    protected $casts = ['report_date' => 'date', 'summary' => 'array', 'insights' => 'array'];
}
