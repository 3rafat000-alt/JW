<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateAssistantRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'name' => 'required|string|max:80', 'persona_prompt' => 'nullable|string|max:6000', 'tone' => 'nullable|string|max:300',
            'greeting' => 'nullable|string|max:1000', 'disclosure' => 'nullable|string|max:600',
            'rules' => 'nullable|array|max:40', 'rules.*' => 'string|max:400', 'forbidden_topics' => 'nullable|string|max:1000',
            'model' => 'required|string|max:120', 'temperature' => 'required|numeric|between:0,1.5',
            'max_reply_chars' => 'required|integer|between:150,1500', 'handoff_after_messages' => 'required|integer|between:1,30',
            'auto_reply_enabled' => 'required|boolean', 'whatsapp_number' => 'nullable|string|max:32', 'owner_alert_number' => ['nullable', 'string', 'regex:/^\+?[0-9 ()-]{8,20}$/'], 'whatsapp_prefill' => 'nullable|string|max:400',
            'site_content' => 'nullable|array',
        ];
    }
}
