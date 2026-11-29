<?php

namespace App\Infrastructure\Push;

use App\Domain\Notification\Models\PushSubscription;
use Illuminate\Support\Facades\Log;
use Minishlink\WebPush\Subscription;
use Minishlink\WebPush\WebPush;
use Throwable;

/** إرسال Web Push (VAPID) عبر minishlink/web-push. 404/410 تعني أن الاشتراك انتهى فيُحذف. */
class WebPushGateway implements PushGateway
{
    public function send(PushSubscription $sub, array $payload): string
    {
        try {
            $webPush = new WebPush(['VAPID' => [
                'subject' => (string) config('jw.push.subject'),
                'publicKey' => (string) config('jw.push.public_key'),
                'privateKey' => (string) config('jw.push.private_key'),
            ]], ['TTL' => 3600, 'urgency' => ($payload['urgent'] ?? false) ? 'high' : 'normal']);

            $report = $webPush->sendOneNotification(
                Subscription::create(['endpoint' => $sub->endpoint, 'keys' => ['p256dh' => $sub->p256dh, 'auth' => $sub->auth]]),
                json_encode($payload, JSON_UNESCAPED_UNICODE),
            );

            if ($report->isSuccess()) {
                return 'ok';
            }

            return $report->isSubscriptionExpired() ? 'gone' : 'failed';
        } catch (Throwable $e) {
            Log::warning('push_send_failed', ['error' => $e->getMessage()]);

            return 'failed';
        }
    }
}
