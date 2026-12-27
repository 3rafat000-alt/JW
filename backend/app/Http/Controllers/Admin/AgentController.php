<?php

namespace App\Http\Controllers\Admin;

use App\Application\Conversation\IntakeEngine;
use App\Domain\Conversation\Models\Conversation;
use App\Domain\Conversation\Models\Message;
use App\Domain\Learning\Models\LearningLog;
use App\Domain\Tracking\Models\Conversion;
use App\Domain\Tracking\Models\TrackingEvent;
use App\Http\Controllers\Controller;
use App\Support\DateRange;
use Illuminate\Http\Request;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;

/** لوحة ذكاء الوكيلة: مؤشرات الاستقبال، المواضيع، الأسئلة، المتابعة، فجوات المعرفة، ونتائج التعلّم — كلها من بيانات حقيقية. */
#[Group('Admin - Agent', description: 'WhatsApp reception agent: intake, learning, knowledge gaps and quality metrics.', weight: 10)]
class AgentController extends Controller
{
    #[Endpoint(title: 'Agent intelligence overview', description: 'Aggregated metrics computed from conversations, messages, tracking events, conversions and learning logs.')]
    #[Response(200, description: 'Agent metrics')]
    public function __invoke(IntakeEngine $intake, Request $r)
    {
        $now = now();
        $range = DateRange::fromRequest($r);

        $convsQuery = Conversation::query()->orderByDesc('id');
        if ($range) {
            $convsQuery->whereBetween('created_at', [$range->from, $range->to]);
        }
        $convs = $convsQuery->limit(2000)->get([
            'id', 'channel', 'status', 'lead_stage', 'contact_name', 'contact_phone', 'ref_code',
            'intake', 'agent_stage', 'last_message_at', 'human_controlled', 'unanswered_since', 'created_at',
        ]);
        $convIds = $convs->pluck('id')->all();

        $payQ = Conversion::where('type', 'booked')->whereIn('conversation_id', $convIds);
        if ($range) {
            $payQ->whereBetween('occurred_at', [$range->from, $range->to]);
        }
        $payments = $payQ->get(['conversation_id', 'value']);
        $payByConv = $payments->groupBy('conversation_id');
        $buyers = $payments->pluck('conversation_id')->unique()->count();
        $vips = $payByConv->filter(fn ($rows) => $rows->count() >= 2)->count();

        $msgBase = fn () => Message::whereIn('conversation_id', $convIds)->when($range, fn ($q) => $q->whereBetween('created_at', [$range->from, $range->to]));
        $userMessages = $msgBase()->where('role', 'user')->orderByDesc('id')->limit(1500)->pluck('content');
        $assistantCount = $msgBase()->where('role', 'assistant')->count();
        $fallbackCount = $msgBase()->where('role', 'assistant')->where('content', 'like', '%النظام عندي ثقيل شوي%')->count();
        $eventRange = fn () => TrackingEvent::query()->when($range, fn ($q) => $q->whereBetween('created_at', [$range->from, $range->to]));

        $intakeList = $convs->pluck('intake')->filter(fn ($i) => is_array($i) && count($i) > 0);
        $avgCompleteness = $intakeList->count() > 0
            ? (int) round($intakeList->avg(fn ($i) => (int) ($i['completeness'] ?? $intake->completeness($i))))
            : 0;
        $intakeFilled = $convs->filter(fn (Conversation $c) => is_array($c->intake) && ! empty($c->intake['name']) && ! empty($c->intake['topic']))->count();

        // أكثر المواضيع: من ملف الاستقبال، وإن لم يوجد نستنتجها من أول/آخر رسالة للزبونة.
        $topicCounts = [];
        foreach ($convs as $c) {
            $topics = is_array($c->intake) && ! empty($c->intake['topics']) ? (array) $c->intake['topics'] : [];
            if (! $topics) {
                $lastUser = Message::where('conversation_id', $c->id)->where('role', 'user')->orderByDesc('id')->value('content');
                $topics = $intake->detectTopics((string) $lastUser);
            }
            foreach (array_unique($topics) as $t) {
                $topicCounts[$t] = ($topicCounts[$t] ?? 0) + 1;
            }
        }
        arsort($topicCounts);

        // أكثر الأسئلة تكراراً (نص رسائل الزبونات).
        $qCounts = [];
        foreach ($userMessages as $content) {
            $t = trim(preg_replace('/\s+/u', ' ', (string) $content) ?? '');
            if (mb_strlen($t) < 6 || mb_strlen($t) > 180) {
                continue;
            }
            $qCounts[$t] = ($qCounts[$t] ?? 0) + 1;
        }
        arsort($qCounts);

        $needsFollowup = $convs->filter(fn (Conversation $c) => $c->status === 'waiting' || $c->human_controlled || $c->unanswered_since !== null)
            ->take(10)->map(fn (Conversation $c) => [
                'id' => $c->id,
                'name' => $c->contact_name ?: ($c->contact_phone ? '+'.$c->contact_phone : 'زائرة '.$c->ref_code),
                'ref_code' => $c->ref_code,
                'channel' => $c->channel,
                'stage_label' => IntakeEngine::stageLabel($c->agent_stage),
                'reason' => $c->human_controlled ? 'بيد المالكة' : ($c->status === 'waiting' ? 'بانتظار الرد' : 'رسالة بلا رد'),
                'last_message_at' => $c->last_message_at?->toIso8601String(),
            ])->values()->all();

        $logs = LearningLog::query()
            ->when($range, fn ($q) => $q->whereDate('run_date', '>=', $range->from->toDateString())->whereDate('run_date', '<=', $range->to->toDateString()))
            ->orderByDesc('run_date')->orderByDesc('id')->limit(60)->get();
        $gaps = [];
        foreach ($logs as $log) {
            foreach ((array) ($log->suggested_knowledge ?? []) as $k) {
                if (is_array($k) && ! empty($k['title'])) {
                    $gaps[] = ['title' => $k['title'], 'content' => mb_substr((string) ($k['content'] ?? ''), 0, 220), 'run_date' => $log->run_date?->toDateString()];
                }
                if (count($gaps) >= 10) {
                    break 2;
                }
            }
        }

        $stages = $convs->groupBy(fn (Conversation $c) => $c->agent_stage ?: 'unset')
            ->map(fn ($rows, $k) => ['key' => $k, 'label' => $k === 'unset' ? 'غير محددة' : IntakeEngine::stageLabel($k), 'count' => $rows->count()])
            ->sortByDesc('count')->values()->all();

        return [
            'generated_at' => $now->toIso8601String(),
            'range' => $range ? ['from' => $range->from->toIso8601String(), 'to' => $range->to->toIso8601String()] : null,
            'totals' => [
                'conversations' => $convs->count(),
                'new_24h' => $convs->where('created_at', '>=', $now->copy()->subDay())->count(),
                'new_7d' => $convs->where('created_at', '>=', $now->copy()->subDays(7))->count(),
                'completed' => $convs->filter(fn (Conversation $c) => $c->status === 'closed' || $c->lead_stage === 'booked')->count(),
                'whatsapp_conversations' => $convs->where('channel', 'whatsapp')->count(),
                'whatsapp_received_events' => $eventRange()->where('event', 'whatsapp_received')->count(),
                'whatsapp_handoffs' => $eventRange()->where('event', 'whatsapp_handoff')->count(),
                'buyers' => $buyers,
                'vips' => $vips,
                'geo_shared' => $eventRange()->where('event', 'geolocation')->distinct('conversation_id')->count('conversation_id'),
            ],
            'intake' => [
                'avg_completeness' => $avgCompleteness,
                'filled_conversations' => $intakeFilled,
                'with_intake' => $intakeList->count(),
            ],
            'reply_quality' => [
                'assistant_messages' => $assistantCount,
                'user_messages' => $userMessages->count(),
                'fallback_replies' => $fallbackCount,
                'reply_ratio' => $userMessages->count() > 0 ? (int) round(($assistantCount / $userMessages->count()) * 100) : 0,
            ],
            'stages' => $stages,
            'top_topics' => collect($topicCounts)->take(10)->map(fn ($n, $t) => ['topic' => $t, 'count' => $n])->values()->all(),
            'top_questions' => collect($qCounts)->take(10)->map(fn ($n, $q) => ['question' => $q, 'count' => $n])->values()->all(),
            'needs_followup' => $needsFollowup,
            'knowledge_gaps' => $gaps,
            'learning' => [
                'runs_total' => $logs->count(),
                'pending' => $logs->where('status', 'pending')->count(),
                'applied' => $logs->where('status', 'applied')->count(),
                'running' => $logs->whereIn('status', ['queued', 'running'])->count(),
                'recent' => $logs->take(6)->map(fn (LearningLog $l) => [
                    'id' => $l->id,
                    'run_date' => $l->run_date?->toDateString(),
                    'kind' => $l->kind ?? 'daily',
                    'status' => $l->status,
                    'conversations_analyzed' => $l->conversations_analyzed,
                    'messages_analyzed' => $l->messages_analyzed,
                    'summary' => $l->summary,
                    'rules_count' => is_array($l->applied_rules) ? count($l->applied_rules) : 0,
                    'progress' => $l->progress,
                    'created_at' => $l->created_at?->toIso8601String(),
                ])->values()->all(),
            ],
        ];
    }
}
