<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class ReplyRequest extends FormRequest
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
             * Message sent as the owner (WhatsApp conversations are delivered through the bridge).
             *
             * @example أهلاً بكِ، يسعدني خدمتكِ.
             */
            'content' => 'required|string|max:2000',
        ];
    }
}
