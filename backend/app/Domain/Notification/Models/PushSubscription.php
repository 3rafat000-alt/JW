<?php

namespace App\Domain\Notification\Models;

use Illuminate\Database\Eloquent\Model;

class PushSubscription extends Model
{
    protected $guarded = [];

    protected $hidden = ['p256dh', 'auth', 'endpoint'];

    protected $casts = ['prefs' => 'array', 'last_success_at' => 'datetime'];

    /** يستقبل الجهاز هذه الفئة؟ (الافتراضي: نعم، إلا إن أطفأتها المالكة). */
    public function wants(string $category): bool
    {
        return ($this->prefs[$category] ?? true) !== false;
    }
}
