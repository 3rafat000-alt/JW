<?php

namespace App\Infrastructure\Voice;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * محرّك الصوت المجرّد عن المزوّد: يحوّل نص الوكيلة إلى كلام بصوت صاحبة الصوت المستنسخ.
 * المزوّد الحالي: ElevenLabs (يدعم العربية الفصحى/الخليجية عبر eleven_multilingual_v2).
 * لا يعمل حتى تُضبط متغيّرات البيئة VOICE_API_KEY و VOICE_ID وتُعتمد العيّنات بشرياً.
 */
class VoiceEngine
{
    public function provider(): string
    {
        return (string) config('jw.voice.provider', 'elevenlabs');
    }

    public function configured(): bool
    {
        return filled(config('jw.voice.key')) && filled(config('jw.voice.voice_id'));
    }

    /** يولّد كلاماً من نص ويعيد بايتات MP3، أو null إن لم يكن المزوّد مهيّأً/فشل. */
    public function synthesize(string $text): ?string
    {
        if (! $this->configured()) {
            return null;
        }
        try {
            $resp = Http::withHeaders(['xi-api-key' => (string) config('jw.voice.key')])
                ->timeout(45)
                ->accept('audio/mpeg')
                ->post('https://api.elevenlabs.io/v1/text-to-speech/'.config('jw.voice.voice_id'), [
                    'text' => $text,
                    'model_id' => (string) config('jw.voice.model', 'eleven_multilingual_v2'),
                    'voice_settings' => [
                        'stability' => 0.5,
                        'similarity_boost' => 0.8,
                        'style' => 0.2,
                        'use_speaker_boost' => true,
                    ],
                ]);
            if (! $resp->successful()) {
                Log::warning('voice_synthesize_failed', ['status' => $resp->status()]);

                return null;
            }

            return $resp->body();
        } catch (Throwable $e) {
            Log::warning('voice_synthesize_failed', ['error' => $e->getMessage()]);

            return null;
        }
    }
}
