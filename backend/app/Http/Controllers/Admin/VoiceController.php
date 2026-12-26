<?php

namespace App\Http\Controllers\Admin;

use App\Domain\Assistant\Models\AssistantSetting;
use App\Domain\Assistant\Models\VoiceRecording;
use App\Http\Controllers\Controller;
use App\Infrastructure\Voice\VoiceEngine;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

#[Group('Admin - Voice', description: 'Voice identity for the WhatsApp agent: consent, recordings, provider status and the enable/disable switch.', weight: 11)]
class VoiceController extends Controller
{
    public function __construct(private VoiceEngine $engine) {}

    /** @return array<string, mixed> */
    private function payload(): array
    {
        $s = AssistantSetting::current();

        return [
            'enabled' => (bool) $s->voice_enabled,
            'status' => $s->voice_status ?: 'not_configured',
            'provider' => $s->voice_provider ?: $this->engine->provider(),
            'provider_configured' => $this->engine->configured(),
            'voice_id' => $s->voice_id,
            'consent_at' => $s->voice_consent_at?->toIso8601String(),
            'consent_by' => $s->voice_consent_by,
            'revoked_at' => $s->voice_revoked_at?->toIso8601String(),
            'recordings' => VoiceRecording::orderByDesc('id')->get()->map(fn (VoiceRecording $r) => [
                'id' => $r->id,
                'original_name' => $r->original_name,
                'mime' => $r->mime,
                'size' => $r->size,
                'created_at' => $r->created_at?->toIso8601String(),
            ])->all(),
            // الإرسال الصوتي عبر جسر واتساب (تحويل الصوت الوارد إلى نص + إرسال صوت) يحتاج تحديث الجسر ونشراً مستقلاً.
            'whatsapp_audio_bridge' => false,
        ];
    }

    #[Endpoint(title: 'Voice identity status', description: 'Current voice settings, provider configuration state, consent timestamp, and uploaded recordings.')]
    #[Response(200, description: 'Voice status')]
    public function index()
    {
        return $this->payload();
    }

    #[Endpoint(title: 'Update voice settings', description: 'Enable/disable voice replies, record explicit consent, set provider and voice id. Enabling requires consent, at least one recording and a configured provider.')]
    #[Response(200, description: 'Updated voice status')]
    public function update(Request $r)
    {
        $d = $r->validate([
            'enabled' => 'nullable|boolean',
            'consent' => 'nullable|boolean',
            'consent_by' => 'nullable|string|max:120',
            'provider' => 'nullable|string|max:32',
            'voice_id' => 'nullable|string|max:120',
        ]);
        $s = AssistantSetting::current();

        if (array_key_exists('consent', $d)) {
            if ($d['consent']) {
                if (! $s->voice_consent_at) {
                    $s->voice_consent_at = now();
                }
                $s->voice_consent_by = $d['consent_by'] ?? $s->voice_consent_by;
                $s->voice_revoked_at = null;
            } else {
                $s->voice_consent_at = null;
                $s->voice_consent_by = null;
                $s->voice_revoked_at = now();
            }
        }
        if (! empty($d['provider'])) {
            $s->voice_provider = $d['provider'];
        }
        if (array_key_exists('voice_id', $d)) {
            $s->voice_id = $d['voice_id'];
        }

        $wantEnable = array_key_exists('enabled', $d) ? (bool) $d['enabled'] : (bool) $s->voice_enabled;
        if ($wantEnable) {
            if (! $s->voice_consent_at) {
                throw ValidationException::withMessages(['consent' => 'لا يمكن تفعيل الصوت قبل تسجيل موافقة صاحبة الصوت الصريحة.']);
            }
            if (! VoiceRecording::exists()) {
                throw ValidationException::withMessages(['recordings' => 'لا يمكن تفعيل الصوت قبل رفع تسجيل صوتي واحد على الأقل.']);
            }
            if (! $this->engine->configured()) {
                throw ValidationException::withMessages(['provider' => 'مزوّد الصوت غير مهيّأ: يحتاج VOICE_API_KEY و VOICE_ID في بيئة الخادم ثم إنشاء النسخة الصوتية.']);
            }
            $s->voice_enabled = true;
            $s->voice_status = 'pending_human_approval';
        } else {
            $s->voice_enabled = false;
            $s->voice_status = $s->voice_consent_at ? 'disabled' : ($s->voice_revoked_at ? 'revoked' : 'not_configured');
        }
        $s->save();

        return $this->payload();
    }

    #[Endpoint(title: 'Upload a voice recording', description: 'Private upload of the voice owner recordings (mp3, m4a, wav, ogg, webm, aac; max 25 MB). Only stored, never exposed publicly.')]
    #[Response(200, description: 'Uploaded recording')]
    public function upload(Request $r)
    {
        $r->validate([
            'file' => 'required|file|mimes:mp3,m4a,wav,ogg,webm,aac,mp4|max:25600',
        ]);
        $file = $r->file('file');
        $name = 'voice/'.now()->format('YmdHis').'-'.bin2hex(random_bytes(6)).'.'.$file->getClientOriginalExtension();
        Storage::disk('local')->putFileAs('', $file, $name);
        $rec = VoiceRecording::create([
            'filename' => $name,
            'original_name' => mb_substr((string) $file->getClientOriginalName(), 0, 190),
            'mime' => (string) $file->getMimeType(),
            'size' => (int) $file->getSize(),
        ]);

        return ['ok' => true, 'recording' => ['id' => $rec->id, 'original_name' => $rec->original_name, 'size' => $rec->size, 'mime' => $rec->mime, 'created_at' => $rec->created_at?->toIso8601String()]];
    }

    #[Endpoint(title: 'Delete a voice recording', description: 'Removes the stored file and its record. Disables the voice if it was the last recording.')]
    #[Response(200, description: 'Deleted')]
    public function destroy(VoiceRecording $recording)
    {
        Storage::disk('local')->delete($recording->filename);
        $recording->delete();
        if (! VoiceRecording::exists()) {
            $s = AssistantSetting::current();
            if ($s->voice_enabled) {
                $s->voice_enabled = false;
                $s->voice_status = 'disabled';
                $s->save();
            }
        }

        return ['ok' => true];
    }

    #[Endpoint(title: 'Revoke voice consent', description: 'Withdraws consent immediately and disables voice replies. The provider-side clone must also be deleted at the provider by the account owner.')]
    #[Response(200, description: 'Revoked')]
    public function revoke()
    {
        $s = AssistantSetting::current();
        $s->voice_enabled = false;
        $s->voice_consent_at = null;
        $s->voice_consent_by = null;
        $s->voice_revoked_at = now();
        $s->voice_status = 'revoked';
        $s->save();

        return $this->payload();
    }

    #[Endpoint(title: 'Generate a voice sample', description: 'Synthesizes a short Arabic sample with the configured provider. Fails with 422 until the provider key and voice id are configured and the clone exists.')]
    #[Response(200, description: 'Audio sample as base64')]
    public function test()
    {
        if (! $this->engine->configured()) {
            throw ValidationException::withMessages(['provider' => 'مزوّد الصوت غير مهيّأ بعد: يحتاج VOICE_API_KEY و VOICE_ID في بيئة الخادم.']);
        }
        $audio = $this->engine->synthesize('أهلاً بكِ، أنا أمينة، سكرتيرة الشيخة نهلى آل شامان. حياكِ الله، وش اللي يضايقكِ؟');
        if ($audio === null) {
            throw ValidationException::withMessages(['provider' => 'تعذّر توليد عيّنة الصوت من المزوّد. راجعي المفتاح ومعرف الصوت.']);
        }

        return ['ok' => true, 'mime' => 'audio/mpeg', 'base64' => base64_encode($audio)];
    }
}
