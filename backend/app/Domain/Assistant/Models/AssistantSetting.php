<?php

namespace App\Domain\Assistant\Models;

use App\Application\Assistant\Voice;
use Illuminate\Database\Eloquent\Model;

class AssistantSetting extends Model
{
    protected $guarded = [];

    protected $casts = [
        'rules' => 'array',
        'temperature' => 'float',
        'auto_reply_enabled' => 'boolean',
        'voice_enabled' => 'boolean',
        'voice_consent_at' => 'datetime',
        'voice_revoked_at' => 'datetime',
        'site_content' => 'array',
    ];

    /** إعدادات المالكة: سجل واحد يُنشأ عند أول طلب بقيم افتراضية آمنة. */
    public static function current(): self
    {
        return self::first() ?? self::create([
            'name' => 'نهلى آل شامان',
            'tone' => Voice::TONE,
            'greeting' => Voice::GREETING,
            'disclosure' => Voice::DISCLOSURE,
            'persona_prompt' => Voice::PERSONA,
            'rules' => Voice::RULES,
            'whatsapp_prefill' => Voice::WHATSAPP_PREFILL,
        ]);
    }
}
