<?php

namespace App\Application\Ads;

use App\Application\WhatsApp\WhatsappStatus;
use App\Domain\Ads\Models\AdsGuardCampaign;
use App\Domain\Ads\Models\AdsGuardState;
use App\Infrastructure\GoogleAds\GoogleAdsClient;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * حارس إعلانات واتساب: عند انقطاع واتساب المستمر (بعد فترة سماح) يوقف
 * الحملات المفعّلة في Google Ads، وعند عودة الاتصال يعيد فقط الحملات
 * التي أوقفها هو بنفسه. يعمل كل دقيقة عبر المجدول.
 */
class WhatsappAdsGuard
{
    public function __construct(
        private WhatsappStatus $whatsapp,
        private GoogleAdsClient $ads,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function status(): array
    {
        $state = AdsGuardState::where('key', 'default')->first();
        $wa = $this->whatsapp->current();
        $connected = (bool) $wa['connected'];
        $paused = AdsGuardCampaign::where('status', 'paused')->orderByDesc('updated_at')->get();
        $configured = $this->ads->configured();
        $enabled = (bool) config('jw.ads_guard.enabled', true);
        $grace = (int) config('jw.ads_guard.grace_seconds', 60);

        $status = 'idle';
        if (! $enabled) {
            $status = 'disabled';
        } elseif (! $configured) {
            $status = 'unconfigured';
        } elseif ($connected) {
            $status = $paused->isNotEmpty() ? 'paused' : 'idle';
        } elseif ($state?->disconnected_since && now()->lt($state->disconnected_since->copy()->addSeconds($grace))) {
            $status = 'waiting';
        } else {
            $status = $paused->isNotEmpty() ? 'paused' : 'waiting';
        }

        return [
            'enabled' => $enabled,
            'configured' => $configured,
            'missing' => $this->ads->missing(),
            'customer_id' => $this->ads->customerId() ?: null,
            'status' => $status,
            'whatsapp_connected' => $connected,
            'whatsapp_state' => (string) $wa['state'],
            'disconnected_since' => $state?->disconnected_since?->toIso8601String(),
            'grace_seconds' => $grace,
            'paused_campaigns' => $paused->map(fn (AdsGuardCampaign $c) => [
                'campaign_id' => $c->campaign_id,
                'campaign_name' => $c->campaign_name,
                'paused_at' => $c->paused_at?->toIso8601String(),
                'last_error' => $c->last_error,
            ])->values()->all(),
            'last_run_at' => $state?->last_run_at?->toIso8601String(),
            'last_action' => $state?->last_action,
            'last_action_at' => $state?->last_action_at?->toIso8601String(),
            'last_error' => $state?->last_error,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function run(): array
    {
        if (! (bool) config('jw.ads_guard.enabled', true)) {
            return $this->status();
        }

        $lock = Cache::lock('jw:ads_guard_lock', 120);
        if (! $lock->acquire()) {
            return $this->status();
        }

        try {
            $state = AdsGuardState::firstOrCreate(['key' => 'default']);
            $state->update(['last_run_at' => now()]);
            $wa = $this->whatsapp->current(true);

            if ((bool) $wa['connected']) {
                $state->update(['disconnected_since' => null]);
                $this->resumePaused($state);
            } else {
                $this->handleDisconnected($state);
            }
        } catch (Throwable $e) {
            Log::warning('ads_guard_failed', ['error' => $e->getMessage()]);
        } finally {
            $lock->release();
        }

        return $this->status();
    }

    private function handleDisconnected(AdsGuardState $state): void
    {
        if (! $state->disconnected_since) {
            $state->update(['disconnected_since' => now(), 'last_action' => 'disconnect_noted', 'last_action_at' => now()]);

            return;
        }

        $grace = (int) config('jw.ads_guard.grace_seconds', 60);
        if (now()->lt($state->disconnected_since->copy()->addSeconds($grace))) {
            return;
        }

        if (! $this->ads->configured()) {
            $state->update([
                'last_action' => 'unconfigured',
                'last_action_at' => now(),
                'last_error' => 'بيانات Google Ads ناقصة: '.implode('، ', $this->ads->missing()),
            ]);

            return;
        }

        try {
            $campaigns = $this->ads->enabledCampaigns();
            $pausedCount = 0;
            foreach ($campaigns as $campaignId => $campaignName) {
                $existing = AdsGuardCampaign::where('customer_id', $this->ads->customerId())
                    ->where('campaign_id', (string) $campaignId)
                    ->first();
                if ($existing && $existing->status === 'paused') {
                    continue;
                }
                $this->ads->setCampaignStatus((string) $campaignId, 'PAUSED');
                AdsGuardCampaign::updateOrCreate(
                    ['customer_id' => $this->ads->customerId(), 'campaign_id' => (string) $campaignId],
                    ['campaign_name' => $campaignName, 'status' => 'paused', 'paused_at' => now(), 'resumed_at' => null, 'last_error' => null],
                );
                $pausedCount++;
            }
            $state->update([
                'last_action' => $pausedCount > 0 ? 'paused' : 'pause_checked',
                'last_action_at' => now(),
                'last_error' => null,
            ]);
        } catch (Throwable $e) {
            $message = mb_substr($e->getMessage(), 0, 500);
            Log::warning('ads_guard_pause_failed', ['error' => $message]);
            $state->update(['last_action' => 'pause_failed', 'last_action_at' => now(), 'last_error' => $message]);
        }
    }

    private function resumePaused(AdsGuardState $state): void
    {
        $paused = AdsGuardCampaign::where('status', 'paused')->get();
        if ($paused->isEmpty()) {
            return;
        }
        if (! $this->ads->configured()) {
            $state->update([
                'last_action' => 'resume_unconfigured',
                'last_action_at' => now(),
                'last_error' => 'بيانات Google Ads ناقصة: '.implode('، ', $this->ads->missing()),
            ]);

            return;
        }

        $resumed = 0;
        $lastError = null;
        foreach ($paused as $campaign) {
            try {
                $this->ads->setCampaignStatus($campaign->campaign_id, 'ENABLED');
                $campaign->update(['status' => 'resumed', 'resumed_at' => now(), 'last_error' => null]);
                $resumed++;
            } catch (Throwable $e) {
                $lastError = mb_substr($e->getMessage(), 0, 500);
                $campaign->update(['last_error' => $lastError]);
                Log::warning('ads_guard_resume_failed', ['campaign_id' => $campaign->campaign_id, 'error' => $lastError]);
            }
        }
        $state->update([
            'last_action' => $lastError ? 'resume_partial' : 'resumed',
            'last_action_at' => now(),
            'last_error' => $lastError,
        ]);
        if ($resumed > 0) {
            Log::info('ads_guard_resumed', ['count' => $resumed]);
        }
    }
}
