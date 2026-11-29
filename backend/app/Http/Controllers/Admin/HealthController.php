<?php

namespace App\Http\Controllers\Admin;

use App\Application\Health\HealthReport;
use App\Http\Controllers\Controller;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;

#[Group('Admin - Health', description: 'System health checks in the owner\'s language.', weight: 11)]
class HealthController extends Controller
{
    #[Endpoint(title: 'System health', description: 'Runs the checks now: sheet/Ads sync, assistant replies (failures and credit), WhatsApp bridge, scheduler heartbeat and pending learning approvals. Each check is `ok`, `warn` or `fail` with a plain explanation.')]
    #[Response(200, description: 'Report', type: 'array{status: string, checked_at: string, checks: array<int, array{key: string, label: string, status: string, detail: string}>}')]
    public function __invoke(HealthReport $health)
    {
        return $health->run();
    }
}
