<?php

namespace App\Http\Controllers\Admin;

use App\Application\Ads\WhatsappAdsGuard;
use App\Domain\Ads\Models\AdsProposal;
use App\Domain\Ads\Models\AdsReport;
use App\Http\Controllers\Controller;
use App\Http\Controllers\Public\AdsAgentController;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

#[Group('Admin - Ads agent', description: 'The Google Ads agent\'s daily report and the proposals waiting for the owner\'s acceptance.', weight: 15)]
class AdsController extends Controller
{
    public function __construct(private WhatsappAdsGuard $adsGuard) {}

    #[Endpoint(title: 'Ads agent overview', description: 'Latest report (summary + insights), the proposals (pending first, then the 40 most recent decided ones), when the agent last contacted the server, and the WhatsApp ads-guard state (paused campaigns when WhatsApp is down).')]
    #[Response(200, description: 'Overview', type: 'array{report: ?array<string, mixed>, proposals: array<int, array<string, mixed>>, last_contact_at: ?string, whatsapp_guard: array<string, mixed>}')]
    public function index()
    {
        $report = AdsReport::orderByDesc('report_date')->first();
        $pending = AdsProposal::whereIn('status', ['pending', 'accepted'])->orderByRaw("case status when 'pending' then 0 else 1 end")->orderByDesc('id')->get();
        $done = AdsProposal::whereIn('status', ['applied', 'failed', 'rejected'])->orderByDesc('updated_at')->limit(40)->get();
        $beat = Cache::get(AdsAgentController::HEARTBEAT);

        return [
            'report' => $report ? ['date' => $report->report_date->toDateString(), 'summary' => $report->summary, 'insights' => $report->insights, 'updated_at' => $report->updated_at->toIso8601String()] : null,
            'proposals' => $pending->concat($done)->map(fn (AdsProposal $p) => [
                'id' => $p->id, 'kind' => $p->kind, 'title' => $p->title, 'detail' => $p->detail, 'status' => $p->status,
                'error' => $p->error, 'created_at' => $p->created_at->toIso8601String(),
                'decided_at' => $p->decided_at?->toIso8601String(), 'applied_at' => $p->applied_at?->toIso8601String(),
            ])->values()->all(),
            'last_contact_at' => $beat ? now()->setTimestamp((int) $beat)->toIso8601String() : null,
            'server_time' => now()->toIso8601String(),
            'whatsapp_guard' => $this->adsGuard->status(),
        ];
    }

    #[Endpoint(title: 'Accept a proposal', description: 'Marks a pending proposal as accepted. The agent applies it in Google Ads at its next run (within minutes). `advice` proposals are simply acknowledged.')]
    #[Response(200, description: 'Updated', type: 'array{id: int, status: string}')]
    public function accept(AdsProposal $proposal)
    {
        abort_unless($proposal->status === 'pending', 409, 'تم البتّ في هذا الاقتراح من قبل.');
        // النصيحة لا تحتاج تنفيذاً: «قبولها» اطلاع فقط
        $proposal->update($proposal->kind === 'advice'
            ? ['status' => 'applied', 'decided_at' => now(), 'applied_at' => now()]
            : ['status' => 'accepted', 'decided_at' => now()]);

        return ['id' => $proposal->id, 'status' => $proposal->status];
    }

    #[Endpoint(title: 'Reject a proposal', description: 'Marks a pending proposal as rejected; the agent will not propose the same thing again.')]
    #[Response(200, description: 'Updated', type: 'array{id: int, status: string}')]
    public function reject(AdsProposal $proposal)
    {
        abort_unless($proposal->status === 'pending', 409, 'تم البتّ في هذا الاقتراح من قبل.');
        $proposal->update(['status' => 'rejected', 'decided_at' => now()]);

        return ['id' => $proposal->id, 'status' => $proposal->status];
    }

    #[Endpoint(title: 'Accept all pending proposals of a kind', description: 'Bulk acceptance (e.g. all negative keywords) after the owner reviewed them. `kind` is required so that a single click never approves unrelated changes.')]
    #[Response(200, description: 'Count', type: 'array{accepted: int}')]
    public function acceptAll(Request $r)
    {
        $kind = $r->validate(['kind' => 'required|in:negative,promotion,pause_keyword'])['kind'];
        $n = AdsProposal::where('status', 'pending')->where('kind', $kind)->update(['status' => 'accepted', 'decided_at' => now()]);

        return ['accepted' => $n];
    }
}
