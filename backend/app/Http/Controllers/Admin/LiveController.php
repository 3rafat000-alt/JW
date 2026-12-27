<?php

namespace App\Http\Controllers\Admin;

use App\Domain\Tracking\Models\LiveVisitor;
use App\Domain\Tracking\Models\TrackingEvent;
use App\Http\Controllers\Controller;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;

#[Group('Admin - Live', description: 'Live visitors of the site.', weight: 12)]
class LiveController extends Controller
{
    /** زائر حيّ = آخر نبضة خلال 70 ثانية (النبضة كل ~25 ثانية). */
    private const ONLINE_SECONDS = 70;

    #[Endpoint(title: 'Live visitors', description: 'Visitors active in the last 70 seconds with their journey, the latest site movements feed, the number of visits in the last 24 hours and the top countries. Country is an ISO-3166 alpha-2 code or null.')]
    #[Response(200, description: 'Live snapshot', type: 'array{online: int, last_24h: int, visitors: array<int, array{id: string, country: ?string, path: string, source: ?string, is_ads: bool, seconds_on_site: int, idle_seconds: int, geo: ?array{lat: float, lng: float, accuracy: ?int, at: ?string}, journey: array<int, array{event: string, params: ?array, at: ?string}>}>, feed: array<int, array{visitor: string, country: ?string, event: string, params: ?array, at: ?string}>, locations: array<int, array{id: string, country: ?string, path: string, lat: float, lng: float, accuracy: ?int, at: ?string, seen_at: ?string}>, countries: array<int, array{country: ?string, count: int}>}')]
    public function __invoke()
    {
        $now = now();
        $visitors = LiveVisitor::where('last_seen_at', '>=', $now->copy()->subSeconds(self::ONLINE_SECONDS))
            ->orderByDesc('first_seen_at')->limit(50)->get();

        $visitorIds = $visitors->pluck('visitor_id')->all();
        $journeys = $visitorIds
            ? TrackingEvent::whereIn('visitor_id', $visitorIds)->orderByDesc('id')->limit(800)->get()->groupBy('visitor_id')
            : collect();
        $formatEvent = fn (TrackingEvent $e) => [
            'event' => $e->event,
            'params' => $e->params,
            'at' => $e->created_at?->toIso8601String(),
        ];

        $feedEvents = TrackingEvent::whereNotNull('visitor_id')
            ->where('created_at', '>=', $now->copy()->subHours(2))
            ->orderByDesc('id')->limit(40)->get();
        $feedIds = $feedEvents->pluck('visitor_id')->unique()->values()->all();
        $feedCountries = $feedIds ? LiveVisitor::whereIn('visitor_id', $feedIds)->pluck('country', 'visitor_id') : collect();

        return [
            'online' => $visitors->count(),
            'last_24h' => LiveVisitor::where('first_seen_at', '>=', $now->copy()->subDay())->count(),
            'prev_24h' => LiveVisitor::where('first_seen_at', '>=', $now->copy()->subHours(48))
                ->where('first_seen_at', '<', $now->copy()->subDay())->count(),
            'geo_shared' => LiveVisitor::where('first_seen_at', '>=', $now->copy()->subDay())
                ->whereNotNull('geo_lat')->whereNotNull('geo_lng')->count(),
            'visitors' => $visitors->map(fn (LiveVisitor $v) => [
                'id' => substr($v->visitor_id, 0, 8),
                'country' => $v->country, 'path' => $v->path, 'source' => $v->source, 'is_ads' => $v->is_ads,
                'seconds_on_site' => max(0, $v->first_seen_at->diffInSeconds($v->last_seen_at)),
                'idle_seconds' => max(0, (int) $v->last_seen_at->diffInSeconds($now)),
                'geo' => $v->geo_lat !== null && $v->geo_lng !== null ? [
                    'lat' => $v->geo_lat, 'lng' => $v->geo_lng,
                    'accuracy' => $v->geo_accuracy, 'at' => $v->geo_at?->toIso8601String(),
                ] : null,
                // آخر 25 حركة للزائر (الأحدث أولاً): صفحات فتحها، نقرات، محادثة، موقع…
                'journey' => ($journeys->get($v->visitor_id) ?? collect())->take(25)->map($formatEvent)->values()->all(),
            ])->all(),
            // شريط «حركة الزوار الآن»: آخر أحداث كل الزوار خلال ساعتين.
            'feed' => $feedEvents->map(fn (TrackingEvent $e) => [
                'visitor' => substr((string) $e->visitor_id, 0, 8),
                'country' => $feedCountries->get($e->visitor_id),
                'event' => $e->event,
                'params' => $e->params,
                'at' => $e->created_at?->toIso8601String(),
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
