<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Infrastructure\WhatsApp\BridgeClient;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;

#[Group('Admin - WhatsApp', description: 'Control of the WhatsApp bridge session.', weight: 11)]
class WhatsappController extends Controller
{
    public function __construct(private BridgeClient $bridge) {}

    #[Endpoint(title: 'WhatsApp bridge status', description: 'Connection state and, while pairing, the QR code to scan.')]
    #[Response(200, description: 'Bridge status', type: 'array{state: string, qr: ?string, phone: ?string}', examples: [['state' => 'open', 'qr' => null, 'phone' => '96512345678']])]
    public function status()
    {
        $s = $this->bridge->status();

        return ['state' => $s['state'] ?? 'disconnected', 'qr' => $s['qr'] ?? null, 'phone' => $s['phone'] ?? null];
    }

    #[Endpoint(title: 'Restart the WhatsApp session', description: 'Asks the bridge to restart its socket. `ok` is false if the bridge is unreachable.')]
    #[Response(200, description: 'Command result', type: 'array{ok: bool}', examples: [['ok' => true]])]
    public function restart()
    {
        return ['ok' => $this->bridge->command('/restart')];
    }

    #[Endpoint(title: 'Unlink WhatsApp', description: 'Logs the linked phone out of the bridge (a new QR scan is then required).')]
    #[Response(200, description: 'Command result', type: 'array{ok: bool}', examples: [['ok' => true]])]
    public function logout()
    {
        return ['ok' => $this->bridge->command('/logout')];
    }
}
