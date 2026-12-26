<?php

namespace App\Http\Resources;

use App\Application\Conversation\CustomerProfile;
use App\Application\Conversation\IntakeEngine;
use App\Domain\Conversation\Models\Conversation;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Conversation list row.
 *
 * @mixin Conversation
 */
class ConversationResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $last = $this->messages()->reorder('id', 'desc')->first();
        $pay = $this->conversions()->where('type', 'booked')
            ->selectRaw('count(*) as n, coalesce(sum(value), 0) as s')->first();
        $paymentsCount = (int) ($pay->n ?? 0);
        $paidTotal = (float) ($pay->s ?? 0);
        $class = CustomerProfile::classFrom($this->resource, $paymentsCount);

        return [
            'id' => $this->id, 'channel' => $this->channel, 'status' => $this->status, 'lead_stage' => $this->lead_stage,
            'contact_name' => $this->contact_name, 'contact_phone' => $this->contact_phone, 'contact_is_lid' => (bool) $this->contact_is_lid,
            'last_message_preview' => $last ? mb_substr($last->content, 0, 90) : '', 'last_message_at' => $this->last_message_at?->toIso8601String(),
            // إجمالي المدفوع = مجموع الدفعات (booked) لأنه الآن كل دفعة صف مستقل.
            'tags' => $this->tags ?? [],
            'paid_total' => $paidTotal,
            'payments_count' => $paymentsCount,
            'customer_class' => $class,
            'customer_class_label' => CustomerProfile::label($class),
            'created_at' => $this->created_at?->toIso8601String(), 'unread' => $this->unread, 'human_controlled' => $this->human_controlled, 'ref_code' => $this->ref_code,
            'agent_stage' => $this->agent_stage,
            'agent_stage_label' => IntakeEngine::stageLabel($this->agent_stage),
        ];
    }
}
