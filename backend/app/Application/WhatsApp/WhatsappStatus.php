<?php

namespace App\Application\WhatsApp;

use App\Infrastructure\WhatsApp\BridgeClient;
use Illuminate\Support\Facades\Cache;

/**
 * حالة واتساب المركزية: مصدر واحد لكل مكوّنات النظام (الموقع العام،
 * لوحة الإدارة، حارس إعلانات Google) حتى لا تختلف الإجابات بينها.
 * تُخزَّن مؤقتاً 8 ثوانٍ كحدٍّ أقصى لتخفيف الضغط على الجسر.
 */
class WhatsappStatus
{
    public const CACHE_KEY = 'jw:whatsapp:status';

    public const TTL_SECONDS = 8;

    public function __construct(private BridgeClient $bridge) {}

    /**
     * @return array{state:string, connected:bool, phone:?string, connected_since:?string, last_disconnect:mixed, checked_at:string}
     */
    public function current(bool $fresh = false): array
    {
        if (! $fresh) {
            $cached = Cache::get(self::CACHE_KEY);
            if (is_array($cached) && isset($cached['state'])) {
                return $cached;
            }
        }

        return $this->store($this->bridge->status(2));
    }

    /**
     * يطبّع رد الجسر الخام ويخزّنه، ويعيد النسخة المطبّعة.
     *
     * @param  array<string, mixed>  $raw
     * @return array{state:string, connected:bool, phone:?string, connected_since:?string, last_disconnect:mixed, checked_at:string}
     */
    public function store(array $raw): array
    {
        $state = (string) ($raw['state'] ?? 'disconnected');
        $connected = $state === 'connected' || $state === 'open';
        $phone = preg_replace('/\D+/', '', (string) ($raw['phone'] ?? '')) ?: null;

        $normalized = [
            'state' => $state,
            'connected' => $connected,
            'phone' => $connected ? $phone : null,
            'connected_since' => $raw['connected_since'] ?? null,
            'last_disconnect' => $raw['last_disconnect'] ?? null,
            'checked_at' => now()->toIso8601String(),
        ];

        Cache::put(self::CACHE_KEY, $normalized, self::TTL_SECONDS);

        return $normalized;
    }

    public function connected(): bool
    {
        return (bool) $this->current()['connected'];
    }

    public function forget(): void
    {
        Cache::forget(self::CACHE_KEY);
    }
}
