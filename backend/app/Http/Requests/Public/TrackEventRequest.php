<?php

namespace App\Http\Requests\Public;

use App\Application\Tracking\TrackingService;
use Illuminate\Foundation\Http\FormRequest;

class TrackEventRequest extends FormRequest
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
             * One of the whitelisted events.
             *
             * @example cta_click
             */
            'event' => 'required|string|in:'.implode(',', TrackingService::EVENTS),
            /**
             * Chat session token when the visitor has one.
             *
             * @example 7c0a9a3e-6f1b-4d52-9d1e-1f6c2b8a4e10
             */
            'session_token' => 'nullable|uuid',
            /**
             * Anonymous browser-session id (same as the presence heartbeat) so the visitor's journey can be reconstructed.
             *
             * @example 7c0a9a3e-6f1b-4d52-9d1e-1f6c2b8a4e10
             */
            'visitor_id' => 'nullable|uuid',
            /**
             * Free-form event parameters (max 20 keys kept).
             *
             * @example {"button": "hero"}
             */
            'params' => 'nullable|array',
        ];
    }
}
