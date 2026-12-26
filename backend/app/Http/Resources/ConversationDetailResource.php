<?php

namespace App\Http\Resources;

use App\Application\Conversation\CustomerProfile;
use App\Application\Conversation\IntakeEngine;
use App\Domain\Conversation\Models\Conversation;
use Illuminate\Http\Request;

/**
 * Conversation row + messages, attribution, notes and tracking events.
 *
 * @mixin Conversation
 */
class ConversationDetailResource extends ConversationResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return parent::toArray($request) + [
            'messages' => MessageResource::collection($this->messages)->resolve($request),
            'attribution' => $this->attribution ?? (object) [], 'notes' => $this->notes,
            'events' => $this->events()->latest('id')->take(30)->get(['event', 'params', 'created_at']),
            // تحليل سلوك الزبونة وتصنيفها (زائرة ← متفاعلة ← واصلة واتساب ← مشترية أولى ← VIP).
            'profile' => app(CustomerProfile::class)->analyze($this->resource),
            // ملف الاستقبال المحفوظ ومرحلة المحادثة الحالية.
            'intake' => $this->intake ?? (object) [],
            'memory_summary' => $this->memory_summary,
            'agent_stage' => $this->agent_stage,
            'agent_stage_label' => IntakeEngine::stageLabel($this->agent_stage),
        ];
    }
}
