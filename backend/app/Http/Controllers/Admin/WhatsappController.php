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

    #[Endpoint(title: 'WhatsApp bridge status', description: 'Connection state, QR while pairing, and session diagnostics (paired, login mode, connected since, last disconnect, last auth backup).')]
    #[Response(200, description: 'Bridge status', type: 'array{state: string, qr: ?string, phone: ?string, paired: bool, login: string, connected_since: ?string, last_disconnect: ?array{code: ?int, reason: string, at: string}, auth_backup_at: ?string, auth_backups: int}', examples: [['state' => 'connected', 'qr' => null, 'phone' => '96512345678', 'paired' => true, 'login' => 'phone', 'connected_since' => '2026-12-26T14:00:00+00:00', 'last_disconnect' => null, 'auth_backup_at' => '2026-12-26T14:00:05+00:00', 'auth_backups' => 3]])]
    public function status()
    {
        $s = $this->bridge->status();
        $keys = ['state', 'qr', 'phone', 'paired', 'login', 'connected_since', 'last_disconnect', 'auth_backup_at', 'auth_backups'];

        return array_merge(
            ['state' => 'disconnected', 'qr' => null, 'phone' => null, 'paired' => false, 'login' => 'phone', 'connected_since' => null, 'last_disconnect' => null, 'auth_backup_at' => null, 'auth_backups' => 0],
            array_intersect_key($s, array_flip($keys)),
        );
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
