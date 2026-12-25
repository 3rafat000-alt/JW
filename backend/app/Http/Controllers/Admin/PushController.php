<?php

namespace App\Http\Controllers\Admin;

use App\Application\Notification\PushNotifier;
use App\Domain\Notification\Models\PushSubscription;
use App\Http\Controllers\Controller;
use Closure;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;
use Illuminate\Http\Request;

#[Group('Admin - Push', description: 'Web Push subscriptions of the owner\'s devices (installed PWA).', weight: 13)]
class PushController extends Controller
{
    #[Endpoint(title: 'Push configuration', description: 'The public VAPID key the browser needs to subscribe (null when push is not configured on the server) and how many devices are subscribed.')]
    #[Response(200, description: 'Config', type: 'array{public_key: ?string, devices: int, categories: array<int, string>}')]
    public function config(PushNotifier $push)
    {
        return ['public_key' => $push->enabled() ? config('jw.push.public_key') : null, 'devices' => PushSubscription::count(), 'categories' => PushNotifier::CATEGORIES];
    }

    #[Endpoint(title: 'Subscribe this device', description: 'Stores (or updates) the browser push subscription with the per-category preferences (visits, messages, bookings, crisis, payments).')]
    #[Response(200, description: 'Stored', type: 'array{ok: bool, prefs: array<string, bool>}')]
    public function subscribe(Request $r)
    {
        $d = $r->validate([
            'endpoint' => ['required', 'url:https', 'max:1000', function (string $attr, mixed $value, Closure $fail) {
                $host = strtolower((string) parse_url((string) $value, PHP_URL_HOST));
                $private = $host === '' || $host === 'localhost'
                    || str_ends_with($host, '.local') || str_ends_with($host, '.internal')
                    || (filter_var($host, FILTER_VALIDATE_IP) && ! filter_var($host, FILTER_VALIDATE_IP, FILTER_FLAG_GLOBAL_RANGE));
                if ($private) {
                    $fail('عنوان خدمة الإشعارات غير صالح.');
                }
            }],
            'keys.p256dh' => 'required|string|max:200', 'keys.auth' => 'required|string|max:100',
            'prefs' => 'nullable|array',
        ]);
        $prefs = $this->prefs($d['prefs'] ?? []);

        PushSubscription::updateOrCreate(
            ['endpoint_hash' => hash('sha256', $d['endpoint'])],
            ['endpoint' => $d['endpoint'], 'p256dh' => $d['keys']['p256dh'], 'auth' => $d['keys']['auth'], 'prefs' => $prefs, 'user_agent' => mb_substr((string) $r->userAgent(), 0, 200)],
        );

        return ['ok' => true, 'prefs' => $prefs];
    }

    #[Endpoint(title: 'Update device preferences', description: 'Changes which notification categories this device receives.')]
    #[Response(200, description: 'Updated', type: 'array{ok: bool, prefs: array<string, bool>}')]
    public function prefs_update(Request $r)
    {
        $d = $r->validate(['endpoint' => 'required|url|max:1000', 'prefs' => 'required|array']);
        $sub = PushSubscription::where('endpoint_hash', hash('sha256', $d['endpoint']))->firstOrFail();
        $sub->update(['prefs' => $this->prefs($d['prefs'])]);

        return ['ok' => true, 'prefs' => $sub->prefs];
    }

    #[Endpoint(title: 'Unsubscribe this device', description: 'Removes the push subscription.')]
    #[Response(200, description: 'Removed', type: 'array{ok: bool}')]
    public function unsubscribe(Request $r)
    {
        $d = $r->validate(['endpoint' => 'required|url|max:1000']);
        PushSubscription::where('endpoint_hash', hash('sha256', $d['endpoint']))->delete();

        return ['ok' => true];
    }

    #[Endpoint(title: 'Send a test notification', description: 'Sends a test push to every subscribed device that accepts the `visits` category... and returns how many received it. Rate limit: 6/min.')]
    #[Response(200, description: 'Sent', type: 'array{sent: int}')]
    public function test(PushNotifier $push)
    {
        return ['sent' => $push->sendNow('messages', 'اختبار الإشعارات', 'تعمل الإشعارات على هذا الجهاز.', '/admin/notifications', 'test')];
    }

    /** @return array<string, bool> */
    private function prefs(array $in): array
    {
        $out = [];
        foreach (PushNotifier::CATEGORIES as $c) {
            $out[$c] = array_key_exists($c, $in) ? filter_var($in[$c], FILTER_VALIDATE_BOOL) : true;
        }

        return $out;
    }
}
