<?php

namespace App\Domain\Conversation\Models;

use App\Domain\Tracking\Models\Conversion;
use App\Domain\Tracking\Models\TrackingEvent;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Conversation extends Model
{
    protected $guarded = [];

    protected $casts = [
        'attribution' => 'array',
        'intake' => 'array',
        'human_controlled' => 'boolean',
        'tags' => 'array',
        'last_message_at' => 'datetime',
        'unanswered_since' => 'datetime',
        'unanswered_alerted_at' => 'datetime',
        'imported_at' => 'datetime',
    ];

    protected static function booted(): void
    {
        static::creating(function (self $c) {
            $c->ref_code ??= self::newRefCode();
        });
    }

    public const TAGS = ['vip', 'fake', 'follow'];

    public static function newRefCode(): string
    {
        do {
            $code = 'JW-'.strtoupper(Str::random(6));
        } while (self::where('ref_code', $code)->exists());

        return $code;
    }

    public function messages(): HasMany
    {
        return $this->hasMany(Message::class)->orderBy('id');
    }

    public function conversions(): HasMany
    {
        return $this->hasMany(Conversion::class);
    }

    public function events(): HasMany
    {
        return $this->hasMany(TrackingEvent::class);
    }
}
