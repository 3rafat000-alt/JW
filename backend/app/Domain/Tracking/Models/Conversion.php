<?php

namespace App\Domain\Tracking\Models;

use App\Domain\Conversation\Models\Conversation;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Conversion extends Model
{
    protected $guarded = [];

    protected $casts = ['occurred_at' => 'datetime', 'sheet_synced_at' => 'datetime', 'ads_synced_at' => 'datetime', 'value' => 'float'];

    public function conversation(): BelongsTo
    {
        return $this->belongsTo(Conversation::class);
    }
}
