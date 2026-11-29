<?php

namespace App\Http\Controllers\Public;

use App\Application\Conversation\WhatsappInbound;
use App\Http\Controllers\Controller;
use App\Http\Requests\Public\WhatsappIncomingRequest;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;

#[Group('WhatsApp bridge', description: 'Server-to-server webhook called by the local `whatsapp-bridge` process. Not for browsers.', weight: 3)]
class WhatsappWebhookController extends Controller
{
    #[Endpoint(title: 'Receive an incoming WhatsApp message', description: 'Called by the bridge for every message. Authenticated with the `X-Bridge-Secret` header. Responds immediately (202); the conversation is created/updated and the assistant reply is sent through the bridge after the response. `from_me = true` means the owner typed from the phone, which takes over the conversation.')]
    #[Response(202, description: 'Accepted for asynchronous processing', type: 'array{ok: bool}', examples: [['ok' => true]])]
    #[Response(403, description: 'Missing or wrong `X-Bridge-Secret`')]
    public function incoming(WhatsappIncomingRequest $r, WhatsappInbound $inbound)
    {
        $d = $r->validated();
        // الرد على واتساب قد يستغرق ثواني (نموذج لغوي)؛ نردّ على الجسر فوراً ونعالج بعدها.
        dispatch(fn () => $inbound->handle($d['from'], $d['name'] ?? null, $d['text'], $d['message_id'] ?? null, (bool) ($d['from_me'] ?? false), (bool) ($d['lid'] ?? false)))->afterResponse();

        return response()->json(['ok' => true], 202);
    }
}
