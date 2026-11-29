<?php

namespace App\Domain\Tracking\Models;

use Illuminate\Database\Eloquent\Model;

/** ربط ورقة Google Sheets بحساب خدمة. مفتاح الحساب مشفَّر ولا يُعاد أبداً إلى الواجهة. */
class GoogleSheetConnection extends Model
{
    protected $guarded = [];

    protected $hidden = ['credentials'];

    protected $casts = [
        'credentials' => 'encrypted:array',
        'enabled' => 'boolean',
        'last_synced_at' => 'datetime',
    ];

    public static function active(): ?self
    {
        return self::where('enabled', true)->latest('id')->first();
    }

    public function serviceAccountEmail(): ?string
    {
        return $this->credentials['client_email'] ?? null;
    }
}
