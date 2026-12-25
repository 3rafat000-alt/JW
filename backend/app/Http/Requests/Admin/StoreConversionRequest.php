<?php

namespace App\Http\Requests\Admin;

use App\Domain\Tracking\Enums\ConversionType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreConversionRequest extends FormRequest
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
             * @example 42
             */
            'conversation_id' => 'bail|required|integer|exists:conversations,id',
            /**
             * @example booked
             */
            'type' => ['required', Rule::in(array_column(ConversionType::cases(), 'value'))],
            /**
             * Monetary value in the account currency.
             *
             * @example 150
             */
            'value' => 'nullable|numeric|min:0|max:99999999.99',
        ];
    }
}
