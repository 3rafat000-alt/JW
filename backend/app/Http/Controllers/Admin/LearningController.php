<?php

namespace App\Http\Controllers\Admin;

use App\Application\Learning\DailyLearner;
use App\Application\Learning\DeepLearner;
use App\Domain\Learning\Models\LearningLog;
use App\Http\Controllers\Controller;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;
use Illuminate\Http\Request;

/** سجل التدريب اليومي: ماذا تعلّمت المساعدة وماذا طبّقت من قواعد. */
#[Group('Admin - Learning', description: 'Daily self-training log of the assistant.', weight: 10)]
class LearningController extends Controller
{
    #[Endpoint(title: 'List learning runs', description: 'The last 60 daily self-training runs: what was analysed and which style rules were applied.')]
    #[Response(200, description: 'Learning log', type: 'array<int, array{id: int, run_date: string, conversations_analyzed: int, messages_analyzed: int, summary: ?string, applied_rules: ?array<int, string>, suggested_knowledge: ?array<int, mixed>, status: string, created_at: string}>')]
    public function index()
    {
        return LearningLog::orderByDesc('run_date')->limit(60)
            ->orderByDesc('id')->get(['id', 'run_date', 'kind', 'progress', 'conversations_analyzed', 'messages_analyzed', 'summary', 'applied_rules', 'suggested_knowledge', 'status', 'created_at']);
    }

    #[Endpoint(title: 'Approve proposed rules', description: 'Owner approval: merges the pending run\'s proposed style rules into the assistant rules (max 20 kept) and marks the run applied.')]
    #[Response(200, description: 'Run after approval', type: 'array{id: int, status: string, applied_rules: ?array<int, string>}')]
    public function approve(LearningLog $log, DailyLearner $learner)
    {
        $log = $learner->approve($log);

        return ['id' => $log->id, 'status' => $log->status, 'applied_rules' => $log->applied_rules];
    }

    #[Endpoint(title: 'Reject proposed rules', description: 'Owner rejection: the pending run is marked rejected and its rules are never applied.')]
    #[Response(200, description: 'Run after rejection', type: 'array{id: int, status: string, applied_rules: ?array<int, string>}')]
    public function reject(LearningLog $log, DailyLearner $learner)
    {
        $log = $learner->reject($log);

        return ['id' => $log->id, 'status' => $log->status, 'applied_rules' => $log->applied_rules];
    }

    /** تشغيل يدوي فوري (للمالكة حين تريد تدريباً خارج الموعد). */
    #[Endpoint(title: 'Run learning now', description: 'Default: queues a deep training that reads ALL conversations (web + WhatsApp history) in batches in the background (202; poll the list for `status` queued/running/pending and `progress`). `mode=yesterday` analyses yesterday only, synchronously (500 with the log when it failed). Rate limit: 4/min per IP.')]
    #[Response(200, description: 'Learning run log', type: 'array{id: int, run_date: string, conversations_analyzed: int, messages_analyzed: int, summary: ?string, applied_rules: ?array<int, string>, suggested_knowledge: ?array<int, mixed>, status: string, created_at: string}')]
    public function run(Request $r, DailyLearner $learner, DeepLearner $deep)
    {
        // الافتراضي (زر «تدريب الآن»): تدريب عميق يقرأ كل المحادثات في الخلفية. mode=yesterday يحلّل الأمس فقط فوراً.
        if ($r->input('mode') !== 'yesterday') {
            return response()->json($deep->queue(), 202);
        }
        $log = $learner->run(now()->subDay()->toDateString());

        return response()->json($log, $log->status === 'failed' ? 500 : 200);
    }
}
