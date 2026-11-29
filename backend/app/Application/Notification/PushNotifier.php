<?php

namespace App\Application\Notification;

use App\Domain\Notification\Models\PushSubscription;
use App\Infrastructure\Push\PushGateway;
use App\Support\Deferred;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * إشعارات الدفع إلى أجهزة المالكة (PWA). الفئات: visits, messages, bookings, crisis, payments.
 * كل جهاز يختار فئاته. يُرسَل بعد الاستجابة ولا يُفشل أي طلب.
 */
class PushNotifier
{
    public const CATEGORIES = ['visits', 'messages', 'bookings', 'crisis', 'payments', 'ads'];

    public function __construct(private PushGateway $gateway) {}

    public function enabled(): bool
    {
        return filled(config('jw.push.public_key')) && filled(config('jw.push.private_key'));
    }

    /** يرسل فوراً (للاختبار من اللوحة) ويعيد عدد الأجهزة التي استلمت. */
    public function sendNow(string $category, string $title, string $body, string $url = '/admin', ?string $tag = null, bool $urgent = false): int
    {
        if (! $this->enabled()) {
            return 0;
        }
        $payload = ['title' => $title, 'body' => $body, 'url' => $url, 'tag' => $tag ?? $category, 'urgent' => $urgent, 'category' => $category];
        $sent = 0;
        foreach (PushSubscription::all() as $sub) {
            if (! $sub->wants($category)) {
                continue;
            }
            $r = $this->gateway->send($sub, $payload);
            if ($r === 'ok') {
                $sent++;
                $sub->forceFill(['last_success_at' => now()])->save();
            } elseif ($r === 'gone') {
                $sub->delete();
            }
        }

        return $sent;
    }

    public function notify(string $category, string $title, string $body, string $url = '/admin', ?string $tag = null, bool $urgent = false): void
    {
        try {
            if (! $this->enabled()) {
                return;
            }
            Deferred::run(fn () => $this->sendNow($category, $title, $body, $url, $tag, $urgent));
        } catch (Throwable $e) {
            Log::warning('push_notify_failed', ['error' => $e->getMessage()]);
        }
    }
}
