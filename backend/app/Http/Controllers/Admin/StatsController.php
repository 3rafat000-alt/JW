<?php

namespace App\Http\Controllers\Admin;

use App\Application\Tracking\StatsReport;
use App\Http\Controllers\Controller;
use App\Support\DateRange;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\QueryParameter;
use Dedoc\Scramble\Attributes\Response;
use Illuminate\Http\Request;

#[Group('Admin - Stats', description: 'Dashboard aggregates.', weight: 5)]
class StatsController extends Controller
{
    #[Endpoint(title: 'Dashboard statistics', description: 'Totals, a per-day series and a per-source (UTM) breakdown for the last `days` days (1-365, default 30) or for an explicit `from`/`to` range (Y-m-d, account timezone, max 366 days; takes precedence).')]
    #[Response(200, description: 'Aggregated statistics', type: 'array{totals: array{sessions: int, conversations: int, whatsapp_clicks: int, handoffs: int, qualified: int, whatsapp_conversations: int}, by_day: array<int, array{date: string, sessions: int, conversations: int, handoffs: int, clicks: int}>, by_source: array<int, array{source: string, campaign: string, sessions: int, handoffs: int}>}', examples: [['totals' => ['sessions' => 420, 'conversations' => 96, 'whatsapp_clicks' => 51, 'handoffs' => 38, 'qualified' => 44, 'whatsapp_conversations' => 12], 'by_day' => [['date' => '2026-11-21', 'sessions' => 14, 'conversations' => 3, 'handoffs' => 2, 'clicks' => 1]], 'by_source' => [['source' => 'google', 'campaign' => 'brand-kw', 'sessions' => 210, 'handoffs' => 19]]]])]
    #[QueryParameter('from', description: 'Range start (Y-m-d).', type: 'string', example: '2026-10-23')]
    #[QueryParameter('to', description: 'Range end (Y-m-d).', type: 'string', example: '2026-11-22')]
    #[QueryParameter('days', description: 'Number of days to aggregate (1-365).', type: 'integer', example: 30)]
    public function __invoke(Request $r, StatsReport $report)
    {
        $range = DateRange::fromRequest($r);

        return $range ? $report->range($range) : $report->build((int) $r->query('days', 30));
    }
}
