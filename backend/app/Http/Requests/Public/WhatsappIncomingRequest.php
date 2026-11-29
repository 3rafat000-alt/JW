<?php

namespace App\Http\Requests\Public;

use Illuminate\Foundation\Http\FormRequest;

class WhatsappIncomingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return ['from' => 'required|string|max:64', 'name' => 'nullable|string|max:120', 'text' => 'required|string|max:4000', 'message_id' => 'nullable|string|max:128', 'from_me' => 'boolean', 'lid' => 'boolean'];
    }
}
