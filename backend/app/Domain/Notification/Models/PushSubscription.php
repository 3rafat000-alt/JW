<?php

namespace App\Domain\Notification\Models;

use App\Domain\Conversation\Models\Conversation;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PushSubscription extends Model
{
    protected $guarded = [];

    protected $hidden = ['p256dh', 'auth', 'endpoint'];

    protected $casts = ['prefs' => 'array', 'last_success_at' => 'datetime'];

    /** اشتراك زائرة الموقع يتبع محادثتها؛ اشتراكات المالكة بلا محادثة. */
    public function conversation(): BelongsTo
    {
        return $this->belongsTo(Conversation::class);
    }

    /** يستقبل الجهاز هذه الفئة؟ (الافتراضي: نعم، إلا إن أطفأتها المالكة). */
    public function wants(string $category): bool
    {
        return ($this->prefs[$category] ?? true) !== false;
    }
}
