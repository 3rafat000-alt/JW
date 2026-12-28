<?php

namespace App\Http\Controllers\Public;

use App\Application\WhatsApp\WhatsappStatus;
use App\Domain\Assistant\Models\AssistantSetting;
use App\Http\Controllers\Controller;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;

#[Group('Public - Config', description: 'Runtime configuration for the website.', weight: 2)]
class WhatsappStatusController extends Controller
{
    #[Endpoint(title: 'Get live WhatsApp availability', description: 'Whether WhatsApp is connected right now. When disconnected the number is null (hidden) so the site disables every WhatsApp control.')]
    #[Response(200, description: 'WhatsApp availability', type: 'array{connected: bool, state: string, whatsapp_number: ?string, number_source: string, checked_at: string}')]
    public function __invoke(WhatsappStatus $whatsapp)
    {
        $wa = $whatsapp->current();
        $connected = (bool) $wa['connected'];
        $bridgePhone = $connected ? $wa['phone'] : null;
        $number = null;
        $source = 'hidden';
        if ($connected) {
            $saved = preg_replace('/\D+/', '', (string) AssistantSetting::current()->whatsapp_number) ?: null;
            $number = $bridgePhone ?: $saved;
            $source = $bridgePhone ? 'bridge' : 'fallback';
        }

        return [
            'connected' => $connected,
            'state' => (string) $wa['state'],
            'whatsapp_number' => $number,
            'number_source' => $source,
            'checked_at' => (string) $wa['checked_at'],
        ];
    }
}
