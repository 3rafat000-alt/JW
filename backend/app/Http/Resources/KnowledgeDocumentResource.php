<?php

namespace App\Http\Resources;

use App\Domain\Knowledge\Models\KnowledgeDocument;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin KnowledgeDocument */
class KnowledgeDocumentResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id, 'title' => $this->title, 'category' => $this->category, 'content' => $this->content,
            'is_active' => $this->is_active, 'chunks_count' => $this->chunks()->count(), 'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
