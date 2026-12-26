<?php

namespace App\Http\Controllers\Public;

use App\Application\Notification\PushNotifier;
use App\Domain\Tracking\Models\LiveVisitor;
use App\Http\Controllers\Controller;
use App\Support\Countries;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

#[Group('Public - Presence', description: 'Anonymous heartbeat that powers the live-visitors panel. Stores a random session id and the visitor country only (from Cloudflare `CF-IPCountry`), never an IP address.', weight: 2)]
class PresenceController extends Controller
{
    private const BOT = '/bot|crawl|spider|slurp|headless|lighthouse|monitor|preview|facebookexternalhit|adsbot|mediapartners/i';

    public function __construct(private PushNotifier $push) {}

    #[Endpoint(title: 'Visitor heartbeat', description: 'Called every ~25 s while the page is visible. The first heartbeat of a session counts as a new visit and notifies the owner. Bots are ignored. Rate limit: 20/min per IP.')]
    #[Response(204, description: 'Recorded')]
    public function store(Request $r)
    {
        $d = $r->validate([
            'visitor_id' => 'required|uuid',
            'path' => 'nullable|string|max:200',
            'source' => 'nullable|string|max:60',
            'ads' => 'nullable|boolean',
            'geo_lat' => 'nullable|numeric|between:-90,90',
            'geo_lng' => 'nullable|numeric|between:-180,180',
            'geo_accuracy' => 'nullable|integer|min:0|max:1000000',
        ]);

        if (preg_match(self::BOT, (string) $r->userAgent())) {
            return response()->noContent();
        }

        $cc = strtoupper((string) $r->header('CF-IPCountry'));
        $cc = preg_match('/^[A-Z]{2}$/', $cc) && ! in_array($cc, ['XX', 'T1'], true) ? $cc : null;

        $v = LiveVisitor::firstOrNew(['visitor_id' => $d['visitor_id']]);
        $isNew = ! $v->exists;
        if ($isNew) {
            $v->fill(['country' => $cc, 'source' => $d['source'] ?? null, 'is_ads' => (bool) ($d['ads'] ?? false), 'first_seen_at' => now()]);
        }
        $fill = ['path' => $d['path'] ?? '/', 'last_seen_at' => now()];
        if (isset($d['geo_lat'], $d['geo_lng'])) {
            $fill += [
                'geo_lat' => $d['geo_lat'],
                'geo_lng' => $d['geo_lng'],
                'geo_accuracy' => $d['geo_accuracy'] ?? null,
                'geo_at' => now(),
            ];
        }
        $v->fill($fill)->save();

        if ($isNew) {
            $this->notifyVisit($v);
        }
        if (random_int(1, 50) === 1) {
            LiveVisitor::where('last_seen_at', '<', now()->subDays(2))->delete();
        }

        return response()->noContent();
    }

    /** زيارة جديدة = إشعار. ازدحام الزيارات يُجمَّع: 3 إشعارات في الدقيقة ثم ملخص واحد لكل 10 زوار. */
    private function notifyVisit(LiveVisitor $v): void
    {
        $key = 'jw:visits:'.now()->format('YmdHi');
        Cache::add($key, 0, 120);
        $n = Cache::increment($key);

        $ads = $v->is_ads ? ' · من إعلان Google' : '';
        if ($n <= 3) {
            $this->push->notify('visits', 'زائر جديد', Countries::flag($v->country).' '.Countries::name($v->country).$ads, '/admin', 'visit-'.$v->id);
        } elseif ($n % 10 === 0) {
            $this->push->notify('visits', 'زوار كثر الآن', "$n زائراً خلال الدقيقة الأخيرة", '/admin', 'visits-burst');
        }
    }
}
