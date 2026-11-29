<?php

namespace App\Http\Controllers\Public;

use App\Application\Notification\OwnerAlerts;
use App\Domain\Ads\Models\AdsProposal;
use App\Domain\Ads\Models\AdsReport;
use App\Http\Controllers\Controller;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

#[Group('Agent - Google Ads', description: 'Server-to-server API of the daily Google Ads agent (runs outside the server). Authenticated with `X-Agent-Secret`. The agent only proposes; nothing is changed in the ad account until the owner accepts a proposal in the console.', weight: 14)]
class AdsAgentController extends Controller
{
    public const HEARTBEAT = 'jw:ads_agent_heartbeat';

    #[Endpoint(title: 'Agent: upload report and proposals', description: 'Stores the daily report (upsert by `report_date`) and new proposals. A proposal with an already known `key` is ignored (never re-proposed). Notifies the owner when new proposals arrive.')]
    #[Response(200, description: 'Counts', type: 'array{ok: bool, new_proposals: int}')]
    public function sync(Request $r, OwnerAlerts $alerts)
    {
        $d = $r->validate([
            'report.report_date' => 'required|date_format:Y-m-d', 'report.summary' => 'nullable|array', 'report.insights' => 'nullable|array',
            'proposals' => 'nullable|array|max:200',
            'proposals.*.key' => 'required|string|max:64', 'proposals.*.kind' => 'required|in:'.implode(',', AdsProposal::KINDS),
            'proposals.*.title' => 'required|string|max:200', 'proposals.*.detail' => 'required|array',
        ]);
        Cache::put(self::HEARTBEAT, now()->timestamp, 86400 * 3);

        $report = AdsReport::whereDate('report_date', $d['report']['report_date'])->first() ?? new AdsReport(['report_date' => $d['report']['report_date']]);
        $report->fill(['summary' => $d['report']['summary'] ?? null, 'insights' => $d['report']['insights'] ?? null])->save();

        $new = 0;
        foreach ($d['proposals'] ?? [] as $p) {
            $row = AdsProposal::firstOrCreate(['key' => $p['key']], ['kind' => $p['kind'], 'title' => $p['title'], 'detail' => $p['detail']]);
            $new += $row->wasRecentlyCreated ? 1 : 0;
        }
        if ($new > 0) {
            $alerts->adsProposals($new);
        }

        return ['ok' => true, 'new_proposals' => $new];
    }

    #[Endpoint(title: 'Agent: accepted proposals', description: 'Proposals the owner accepted and that still have to be applied in Google Ads. The agent applies them and reports each result.')]
    #[Response(200, description: 'Accepted proposals', type: 'array<int, array{id: int, kind: string, title: string, detail: array<string, mixed>}>')]
    public function accepted()
    {
        Cache::put(self::HEARTBEAT, now()->timestamp, 86400 * 3);

        return AdsProposal::where('status', 'accepted')->orderBy('id')->limit(50)->get(['id', 'kind', 'title', 'detail']);
    }

    #[Endpoint(title: 'Agent: report the result of applying a proposal', description: 'Marks an accepted proposal as `applied` or `failed` (with a short error).')]
    #[Response(200, description: 'Stored', type: 'array{ok: bool}')]
    public function result(Request $r)
    {
        $d = $r->validate(['id' => 'required|integer', 'status' => 'required|in:applied,failed', 'error' => 'nullable|string|max:400']);
        $p = AdsProposal::where('id', $d['id'])->where('status', 'accepted')->firstOrFail();
        $p->update(['status' => $d['status'], 'applied_at' => $d['status'] === 'applied' ? now() : null, 'error' => $d['error'] ?? null]);

        return ['ok' => true];
    }
}
