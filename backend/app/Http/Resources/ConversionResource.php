<?php

namespace App\Http\Resources;

use App\Domain\Tracking\Models\Conversion;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Conversion */
class ConversionResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id, 'type' => $this->type, 'conversation_id' => $this->conversation_id, 'gclid' => $this->gclid,
            'value' => $this->value, 'currency' => $this->currency,
            'occurred_at' => $this->occurred_at?->toIso8601String(), 'sheet_synced_at' => $this->sheet_synced_at?->toIso8601String(), 'ads_synced_at' => $this->ads_synced_at?->toIso8601String(),
        ];
    }
}
