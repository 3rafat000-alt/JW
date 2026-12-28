<?php

namespace App\Http\Controllers\Admin;

use App\Application\Ads\WhatsappAdsGuard;
use App\Application\WhatsApp\WhatsappStatus;
use App\Domain\Assistant\Models\AssistantSetting;
use App\Http\Controllers\Controller;
use App\Infrastructure\WhatsApp\BridgeClient;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;

#[Group('Admin - WhatsApp', description: 'Control of the WhatsApp bridge session.', weight: 11)]
class WhatsappController extends Controller
{
    public function __construct(
        private BridgeClient $bridge,
        private WhatsappStatus $whatsappStatus,
        private WhatsappAdsGuard $adsGuard,
    ) {}

    #[Endpoint(title: 'WhatsApp bridge status', description: 'Connection state, QR while pairing, session diagnostics, plus the derived live view: what the public site does right now (number hidden / buttons disabled) and the Google Ads guard state.')]
    #[Response(200, description: 'Bridge status', type: 'array{state: string, qr: ?string, phone: ?string, paired: bool, login: string, connected_since: ?string, last_disconnect: ?array{code: ?int, reason: string, at: string}, auth_backup_at: ?string, auth_backups: int, connected: bool, checked_at: string, saved_number: ?string, site: array<string, mixed>, ads_guard: array<string, mixed>}')]
    public function status()
    {
        $s = $this->bridge->status(3);
        $wa = $this->whatsappStatus->store($s);
        $keys = ['state', 'qr', 'phone', 'paired', 'login', 'connected_since', 'last_disconnect', 'auth_backup_at', 'auth_backups'];
        $connected = (bool) $wa['connected'];
        $savedNumber = preg_replace('/\D+/', '', (string) AssistantSetting::current()->whatsapp_number) ?: null;

        return array_merge(
            ['state' => 'disconnected', 'qr' => null, 'phone' => null, 'paired' => false, 'login' => 'phone', 'connected_since' => null, 'last_disconnect' => null, 'auth_backup_at' => null, 'auth_backups' => 0],
            array_intersect_key($s, array_flip($keys)),
            [
                'connected' => $connected,
                'checked_at' => $wa['checked_at'],
                'server_time' => now()->toIso8601String(),
                'saved_number' => $savedNumber,
                'site' => [
                    'whatsapp_available' => $connected,
                    'number_hidden' => ! $connected,
                    'buttons_disabled' => ! $connected,
                    'number' => $connected ? ($wa['phone'] ?: $savedNumber) : null,
                ],
                'ads_guard' => $this->adsGuard->status(),
            ],
        );
    }

    #[Endpoint(title: 'Restart the WhatsApp session', description: 'Asks the bridge to restart its socket. `ok` is false if the bridge is unreachable.')]
    #[Response(200, description: 'Command result', type: 'array{ok: bool}', examples: [['ok' => true]])]
    public function restart()
    {
        $ok = $this->bridge->command('/restart');
        $this->whatsappStatus->forget();

        return ['ok' => $ok];
    }

    #[Endpoint(title: 'Unlink WhatsApp', description: 'Logs the linked phone out of the bridge (a new QR scan is then required).')]
    #[Response(200, description: 'Command result', type: 'array{ok: bool}', examples: [['ok' => true]])]
    public function logout()
    {
        $ok = $this->bridge->command('/logout');
        $this->whatsappStatus->forget();

        return ['ok' => $ok];
    }
}
