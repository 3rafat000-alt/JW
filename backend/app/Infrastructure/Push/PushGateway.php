<?php

namespace App\Infrastructure\Push;

use App\Domain\Notification\Models\PushSubscription;

/** بوابة إرسال إشعار دفع إلى جهاز واحد (قابلة للاستبدال في الاختبارات). */
interface PushGateway
{
    /** @param  array<string, mixed>  $payload  @return 'ok'|'gone'|'failed' */
    public function send(PushSubscription $sub, array $payload): string;
}
