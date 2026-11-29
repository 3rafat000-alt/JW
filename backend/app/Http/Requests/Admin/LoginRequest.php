<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class LoginRequest extends FormRequest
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
             * Optional. The console has a single owner account, so the password alone identifies it.
             *
             * @example admin@jw.local
             */
            'email' => 'nullable|email',
            /**
             * @example your-admin-password
             */
            'password' => 'required|string|max:255',
        ];
    }
}
