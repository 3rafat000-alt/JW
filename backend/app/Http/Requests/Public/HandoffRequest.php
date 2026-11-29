<?php

namespace App\Http\Requests\Public;

use Illuminate\Foundation\Http\FormRequest;

class HandoffRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            /**
             * Visitor name used in the WhatsApp pre-filled text.
             *
             * @example سارة
             */
            'name' => 'nullable|string|max:120',
            /**
             * Visitor phone number.
             *
             * @example +96599998888
             */
            'phone' => 'nullable|string|max:32',
        ];
    }
}
