<?php

namespace App\Http\Requests\Public;

use Illuminate\Foundation\Http\FormRequest;

class SendMessageRequest extends FormRequest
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
             * The visitor's message text (1-1000 chars).
             *
             * @example أحتاج مساعدة في موضوع عائلي
             */
            'content' => 'required|string|min:1|max:1000',
        ];
    }
}
