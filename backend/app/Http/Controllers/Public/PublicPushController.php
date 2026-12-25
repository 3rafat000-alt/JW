<?php

namespace App\Http\Controllers\Public;

use App\Domain\Conversation\Models\Conversation;
use App\Domain\Notification\Models\PushSubscription;
use App\Http\Controllers\Controller;
use Closure;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;
use Illuminate\Http\Request;

#[Group('Public - Push', description: 'Browser notifications of the website visitors: a device subscription is tied to the chat session so the reply of the sheikha reaches the visitor after she leaves the chat.', weight: 2)]
class PublicPushController extends Controller
{
    #[Endpoint(title: 'Subscribe this device for chat notifications', description: 'Stores the browser push subscription of the visitor device for one chat session (by session_token). Re-subscribing the same endpoint updates it. Only https endpoints on public hosts are accepted.')]
    #[Response(200, description: 'Stored', type: 'array{ok: bool}')]
    #[Response(404, description: 'Unknown session token')]
    public function subscribe(Request $r)
    {
        $d = $r->validate([
            'session_token' => 'required|uuid',
            'endpoint' => ['required', 'url:https', 'max:1000', function (string $attr, mixed $value, Closure $fail) {
                $host = strtolower((string) parse_url((string) $value, PHP_URL_HOST));
                $private = $host === '' || $host === 'localhost'
                    || str_ends_with($host, '.local') || str_ends_with($host, '.internal')
                    || (filter_var($host, FILTER_VALIDATE_IP) && ! filter_var($host, FILTER_VALIDATE_IP, FILTER_FLAG_GLOBAL_RANGE));
                if ($private) {
                    $fail('عنوان خدمة الإشعارات غير صالح.');
                }
            }],
            'keys.p256dh' => 'required|string|max:200',
            'keys.auth' => 'required|string|max:100',
        ]);
        $c = Conversation::where('session_token', $d['session_token'])->firstOrFail();

        PushSubscription::updateOrCreate(
            ['endpoint_hash' => hash('sha256', $d['endpoint'])],
            [
                'endpoint' => $d['endpoint'], 'p256dh' => $d['keys']['p256dh'], 'auth' => $d['keys']['auth'],
                'conversation_id' => $c->id, 'user_agent' => mb_substr((string) $r->userAgent(), 0, 200),
            ],
        );

        return ['ok' => true];
    }

    #[Endpoint(title: 'Unsubscribe this device', description: 'Removes the visitor subscription of this device (by its endpoint).')]
    #[Response(200, description: 'Removed', type: 'array{ok: bool}')]
    public function unsubscribe(Request $r)
    {
        $d = $r->validate(['endpoint' => 'required|string|max:1000']);
        PushSubscription::where('endpoint_hash', hash('sha256', $d['endpoint']))->whereNotNull('conversation_id')->delete();

        return ['ok' => true];
    }
}
