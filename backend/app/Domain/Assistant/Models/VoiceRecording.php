<?php

namespace App\Domain\Assistant\Models;

use Illuminate\Database\Eloquent\Model;

/** تسجيل صوتي لصاحبة الصوت (فقط للتوليد بعد الموافقة) — يُخزَّن في القرص الخاص. */
class VoiceRecording extends Model
{
    protected $guarded = [];
}
