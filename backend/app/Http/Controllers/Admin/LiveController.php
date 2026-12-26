<?php

namespace App\Http\Controllers\Admin;

use App\Domain\Tracking\Models\LiveVisitor;
use App\Http\Controllers\Controller;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;

#[Group('Admin - Live', description: 'Live visitors of the site.', weight: 12)]
class LiveController extends Controller
{
    /** زائر حيّ = آخر نبضة خلال 70 ثانية (النبضة كل ~25 ثانية). */
    private const ONLINE_SECONDS = 70;

    #[Endpoint(title: 'Live visitors', description: 'Visitors active in the last 70 seconds (newest first, max 50), the number of visits in the last 24 hours and the top countries. Country is an ISO-3166 alpha-2 code or null.')]
    #[Response(200, description: 'Live snapshot', type: 'array{online: int, last_24h: int, visitors: array<int, array{id: string, country: ?string, path: string, source: ?string, is_ads: bool, seconds_on_site: int, idle_seconds: int}>, countries: array<int, array{country: ?string, count: int}>}')]
    public function __invoke()
    {
        $now = now();
        $live = LiveVisitor::where('last_seen_at', '>=', $now->copy()->subSeconds(self::ONLINE_SECONDS))->orderByDesc('first_seen_at');

        return [
            'online' => (clone $live)->count(),
            'last_24h' => LiveVisitor::where('first_seen_at', '>=', $now->copy()->subDay())->count(),
            'visitors' => $live->limit(50)->get()->map(fn (LiveVisitor $v) => [
                'id' => substr($v->visitor_id, 0, 8),
                'country' => $v->country, 'path' => $v->path, 'source' => $v->source, 'is_ads' => $v->is_ads,
                'seconds_on_site' => max(0, $v->first_seen_at->diffInSeconds($v->last_seen_at)),
                'idle_seconds' => max(0, (int) $v->last_seen_at->diffInSeconds($now)),
                'geo' => $v->geo_lat !== null && $v->geo_lng !== null ? [
                    'lat' => $v->geo_lat, 'lng' => $v->geo_lng,
                    'accuracy' => $v->geo_accuracy, 'at' => $v->geo_at?->toIso8601String(),
                ] : null,
            ])->all(),
            // آخر الزوار الذين شاركوا موقعهم (24 ساعة) حتى لا يختفوا بانتهاء الجلسة الحيّة.
            'locations' => LiveVisitor::where('first_seen_at', '>=', $now->copy()->subDay())
                ->whereNotNull('geo_lat')->whereNotNull('geo_lng')
                ->orderByDesc('last_seen_at')->limit(25)->get()->map(fn (LiveVisitor $v) => [
                    'id' => substr($v->visitor_id, 0, 8),
                    'country' => $v->country, 'path' => $v->path,
                    'lat' => $v->geo_lat, 'lng' => $v->geo_lng, 'accuracy' => $v->geo_accuracy,
                    'at' => $v->geo_at?->toIso8601String(), 'seen_at' => $v->last_seen_at?->toIso8601String(),
                ])->all(),
            'countries' => LiveVisitor::where('first_seen_at', '>=', $now->copy()->subDay())
                ->selectRaw('country, count(*) as count')->groupBy('country')->orderByDesc('count')->limit(8)->get()
                ->map(fn ($r) => ['country' => $r->country, 'count' => (int) $r->count])->all(),
        ];
    }
}
