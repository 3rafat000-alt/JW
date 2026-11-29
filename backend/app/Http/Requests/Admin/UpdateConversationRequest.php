<?php

namespace App\Http\Requests\Admin;

use App\Domain\Conversation\Enums\LeadStage;
use App\Domain\Conversation\Models\Conversation;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateConversationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'status' => ['sometimes', Rule::in(['open', 'waiting', 'closed'])],
            'lead_stage' => ['sometimes', Rule::in(array_column(LeadStage::cases(), 'value'))],
            'tags' => 'sometimes|array|max:3', 'tags.*' => [Rule::in(Conversation::TAGS)],
            'notes' => 'sometimes|nullable|string|max:5000', 'contact_name' => 'sometimes|nullable|string|max:120',
        ];
    }
}
