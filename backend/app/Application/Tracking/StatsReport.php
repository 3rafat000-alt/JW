<?php

namespace App\Application\Tracking;

use App\Domain\Conversation\Models\Conversation;
use App\Domain\Tracking\Models\TrackingEvent;
use App\Support\DateRange;
use Illuminate\Support\Collection;

/** Dashboard aggregates (totals, per-day series, per-source breakdown) for the last N days or a from/to range. */
class StatsReport
{
    /** @return array{totals: array<string,int>, by_day: array<int,array<string,mixed>>, by_source: Collection} */
    public function build(int $days): array
    {
        return $this->range(DateRange::lastDays($days));
    }

    /** @return array{totals: array<string,int>, by_day: array<int,array<string,mixed>>, by_source: Collection} */
    public function range(DateRange $range): array
    {
        $events = TrackingEvent::whereBetween('created_at', [$range->from, $range->to])->get(['event', 'params', 'created_at']);
        $convs = Conversation::whereBetween('created_at', [$range->from, $range->to])->get(['id', 'channel', 'lead_stage', 'attribution', 'created_at']);

        $count = fn (string $e) => $events->where('event', $e)->count();
        $stages = fn (array $s) => $convs->whereIn('lead_stage', $s)->count();

        return [
            'totals' => [
                'sessions' => $count('page_view'), 'conversations' => $convs->count(),
                'whatsapp_clicks' => $count('whatsapp_click'), 'handoffs' => $stages(['handed_off', 'booked']),
                'qualified' => $stages(['qualified', 'handed_off', 'booked']),
                'whatsapp_conversations' => $convs->where('channel', 'whatsapp')->count(),
            ],
            'by_day' => $this->byDay($range, $events, $convs),
            'by_source' => $this->bySource($events, $convs),
        ];
    }

    private function byDay(DateRange $range, $events, $convs): array
    {
        $tz = DateRange::timezone();
        $byDay = [];
        $day = $range->from->copy()->setTimezone($tz)->startOfDay();
        for ($i = 0; $i < $range->days(); $i++) {
            $date = $day->copy()->addDays($i)->toDateString();
            $byDay[$date] = ['date' => $date, 'sessions' => 0, 'conversations' => 0, 'handoffs' => 0, 'clicks' => 0];
        }
        foreach ($events as $e) {
            $d = $e->created_at->copy()->setTimezone($tz)->toDateString();
            if (! isset($byDay[$d])) {
                continue;
            }
            match ($e->event) {
                'page_view' => $byDay[$d]['sessions']++,
                'whatsapp_click' => $byDay[$d]['clicks']++,
                'whatsapp_handoff' => $byDay[$d]['handoffs']++,
                default => null,
            };
        }
        foreach ($convs as $c) {
            $d = $c->created_at->copy()->setTimezone($tz)->toDateString();
            if (isset($byDay[$d])) {
                $byDay[$d]['conversations']++;
            }
        }

        return array_values($byDay);
    }

    private function bySource($events, $convs)
    {
        $src = [];
        foreach ($events->where('event', 'page_view') as $e) {
            $p = $e->params ?? [];
            $k = ($p['utm_source'] ?? $p['source'] ?? 'مباشر').'|'.($p['utm_campaign'] ?? $p['campaign'] ?? '—');
            $src[$k]['sessions'] = ($src[$k]['sessions'] ?? 0) + 1;
        }
        foreach ($convs->whereIn('lead_stage', ['handed_off', 'booked']) as $c) {
            $a = $c->attribution ?? [];
            $k = ($a['source'] ?? 'مباشر').'|'.($a['campaign'] ?? '—');
            $src[$k]['handoffs'] = ($src[$k]['handoffs'] ?? 0) + 1;
        }

        return collect($src)->map(function ($v, $k) {
            [$s, $c] = explode('|', $k);

            return ['source' => $s, 'campaign' => $c, 'sessions' => $v['sessions'] ?? 0, 'handoffs' => $v['handoffs'] ?? 0];
        })->sortByDesc('sessions')->values();
    }
}
