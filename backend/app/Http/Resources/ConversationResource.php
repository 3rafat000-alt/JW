<?php

namespace App\Http\Resources;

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

        return [
            'id' => $this->id, 'channel' => $this->channel, 'status' => $this->status, 'lead_stage' => $this->lead_stage,
            'contact_name' => $this->contact_name, 'contact_phone' => $this->contact_phone, 'contact_is_lid' => (bool) $this->contact_is_lid,
            'last_message_preview' => $last ? mb_substr($last->content, 0, 90) : '', 'last_message_at' => $this->last_message_at?->toIso8601String(),
            // إجمالي المدفوع: «paid_customer» هو الإجمالي الموثّق (money_all) و«booked» أول دفعة فقط.
            // جمعهما معاً كان يحسب الدفعة الأولى مرتين لزبونة دفعت أكثر من مرة.
            'tags' => $this->tags ?? [], 'paid_total' => (float) ($this->conversions()->where('type', 'paid_customer')->max('value') ?? $this->conversions()->where('type', 'booked')->max('value') ?? 0),
            'created_at' => $this->created_at?->toIso8601String(), 'unread' => $this->unread, 'human_controlled' => $this->human_controlled, 'ref_code' => $this->ref_code,
        ];
    }
}
