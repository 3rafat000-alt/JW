<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class KnowledgeRequest extends FormRequest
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
             * @example الجلسات الفردية
             */
            'title' => 'required|string|max:200',
            /**
             * @example service
             */
            'category' => 'required|in:service,price,faq,policy,style,script',
            /**
             * Source text the assistant may quote; chunked for retrieval on save.
             *
             * @example جلسة الإرشاد مدتها ساعة وتُحجز عبر واتساب.
             */
            'content' => 'required|string|max:50000',
            /**
             * Defaults to true on create.
             *
             * @example true
             */
            'is_active' => 'boolean',
        ];
    }
}
