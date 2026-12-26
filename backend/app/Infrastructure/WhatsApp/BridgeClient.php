<?php

namespace App\Infrastructure\WhatsApp;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

/** عميل الجسر المحلي (whatsapp-bridge) الذي يربط واتساب بالنظام. */
class BridgeClient
{
    private function http(int $timeout = 15): PendingRequest
    {
        return Http::baseUrl(rtrim(config('jw.bridge.url'), '/'))
            ->withHeaders(['X-Bridge-Secret' => config('jw.bridge.secret')])
            ->acceptJson()->timeout($timeout);
    }

    /** @param  bool  $lid  المستلمة معرّفة بـ LID (رقمها مخفي): يُراسَل عبر @lid لا @s.whatsapp.net */
    public function send(string $to, string $text, int $timeout = 15, bool $lid = false): bool
    {
        try {
            return $this->http($timeout)->post('/send', ['to' => $to, 'text' => $text] + ($lid ? ['lid' => true] : []))->successful();
        } catch (Throwable $e) {
            Log::warning('bridge_send_failed', ['error' => $e->getMessage()]);

            return false;
        }
    }

    /**
     * يحوّل معرّفات LID إلى أرقام هواتف حقيقية عبر خريطة واتساب في الجسر.
     *
     * @param  array<int, string>  $lids
     * @return array<string, ?string>|null null إن كان الجسر غير متصل
     */
    public function resolve(array $lids): ?array
    {
        try {
            $r = $this->http(30)->post('/resolve', ['lids' => array_values($lids)]);

            return $r->successful() ? (array) $r->json('map') : null;
        } catch (Throwable) {
            return null;
        }
    }

    public function status(int $timeout = 15): array
    {
        try {
            $r = $this->http($timeout)->get('/status');
            if ($r->successful()) {
                return $r->json();
            }
        } catch (Throwable) {
        }

        return ['state' => 'disconnected', 'qr' => null, 'phone' => null];
    }

    public function command(string $path): bool
    {
        try {
            return $this->http()->post($path)->successful();
        } catch (Throwable) {
            return false;
        }
    }
}
