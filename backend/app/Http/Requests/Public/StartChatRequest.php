<?php

namespace App\Http\Requests\Public;

use Illuminate\Foundation\Http\FormRequest;

class StartChatRequest extends FormRequest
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
             * Campaign attribution, any of: source, medium, campaign, term, content.
             *
             * @example {"source": "google", "medium": "cpc", "campaign": "brand-kw"}
             */
            'utm' => 'nullable|array', 'utm.*' => 'nullable|string|max:200',
            /**
             * Google Ads click id.
             *
             * @example Cj0KCQiA_example
             */
            'gclid' => 'nullable|string|max:255',
            /**
             * Topic of the page the visitor is reading (e.g. the service landing page), so the assistant opens knowing it.
             *
             * @example فك السحر والعين
             */
            'topic' => 'nullable|string|max:120',
            /**
             * Google Ads web-to-app click id (iOS).
             *
             * @example wbraid-example
             */
            'wbraid' => 'nullable|string|max:255',
            /**
             * Google Ads app-to-web click id (iOS).
             *
             * @example gbraid-example
             */
            'gbraid' => 'nullable|string|max:255',
            /**
             * @example https://jw.zanjour.com/?utm_source=google
             */
            'landing_url' => 'nullable|string|max:500',
            /**
             * @example https://www.google.com/
             */
            'referrer' => 'nullable|string|max:500',
        ];
    }
}
