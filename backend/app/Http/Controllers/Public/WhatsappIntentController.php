<?php

namespace App\Http\Controllers\Public;

use App\Application\Tracking\WhatsappIntents;
use App\Domain\Conversation\Models\Conversation;
use App\Http\Controllers\Controller;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

#[Group('Public - Chat', description: 'Anonymous website chat widget. A visitor starts a session (receiving an opaque `session_token`), exchanges messages with the AI assistant and can be handed off to WhatsApp.', weight: 1)]
class WhatsappIntentController extends Controller
{
    #[Endpoint(title: 'Register a hidden WhatsApp intent', description: 'Called when the visitor clicks any WhatsApp button. Stores the browser session, optional approximate coordinates and current page so the first incoming WhatsApp message from a new number can be linked to this visit without adding anything to the visitor\'s message text. Expires after 20 minutes.')]
    #[Response(200, description: 'Intent stored', type: 'array{ok: bool, expires_in_minutes: int}', examples: [['ok' => true, 'expires_in_minutes' => 20]])]
    public function store(Request $r, WhatsappIntents $intents)
    {
        $d = $r->validate([
            'session_token' => 'nullable|uuid',
            'visitor_id' => 'nullable|uuid',
            'geo_lat' => 'nullable|numeric|between:-90,90',
            'geo_lng' => 'nullable|numeric|between:-180,180',
            'geo_accuracy' => 'nullable|integer|min:0|max:1000000',
            'first_name' => 'nullable|string|max:40',
            'nationality' => 'nullable|string|max:60',
            'gender' => 'nullable|string|in:female,male',
            'page_path' => 'nullable|string|max:200',
        ]);

        $c = ! empty($d['session_token']) && Str::isUuid($d['session_token'])
            ? Conversation::where('session_token', $d['session_token'])->first()
            : null;

        $geo = [];
        if (isset($d['geo_lat'], $d['geo_lng'])) {
            $geo = ['lat' => (float) $d['geo_lat'], 'lng' => (float) $d['geo_lng'], 'accuracy' => $d['geo_accuracy'] ?? null];
        }

        $profile = array_filter([
            'first_name' => isset($d['first_name']) ? trim((string) $d['first_name']) : null,
            'nationality' => isset($d['nationality']) ? trim((string) $d['nationality']) : null,
            'gender' => $d['gender'] ?? null,
        ], fn ($v) => $v !== null && $v !== '');

        $intents->open($c, $d['visitor_id'] ?? null, $geo, $d['page_path'] ?? null, $profile);

        return ['ok' => true, 'expires_in_minutes' => WhatsappIntents::TTL_MINUTES];
    }
}
