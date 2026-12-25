<?php

namespace App\Http\Controllers\Public;

use App\Application\Notification\OwnerAlerts;
use App\Domain\Conversation\Models\Conversation;
use App\Domain\Conversation\Models\Message;
use App\Http\Controllers\Controller;
use Carbon\Carbon;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

#[Group('WhatsApp bridge', description: 'Server-to-server webhook called by the local `whatsapp-bridge` process. Not for browsers.', weight: 3)]
class WhatsappHistoryController extends Controller
{
    public const STATS = 'jw:wa_history';

    #[Endpoint(title: 'Import old WhatsApp history', description: 'Called by the bridge when WhatsApp delivers the phone\'s chat history after pairing. Stores 1:1 chats and their messages as imported conversations (closed, no assistant reply, no alerts, no conversions) so the deep training can learn from them. Idempotent by message id. Authenticated with `X-Bridge-Secret`.')]
    #[Response(200, description: 'Counts', type: 'array{chats: int, messages: int}')]
    public function store(Request $r, OwnerAlerts $alerts)
    {
        $d = $r->validate([
            'chats' => 'required|array|max:100',
            'chats.*.phone' => 'required|string|max:64', 'chats.*.lid' => 'boolean', 'chats.*.name' => 'nullable|string|max:120',
            'chats.*.messages' => 'required|array|max:1000',
            'chats.*.messages.*.text' => 'required|string|max:4000', 'chats.*.messages.*.id' => 'nullable|string|max:128',
            'chats.*.messages.*.from_me' => 'boolean', 'chats.*.messages.*.ts' => 'nullable|integer',
        ]);

        $chats = 0;
        $messages = 0;
        foreach ($d['chats'] as $chat) {
            $phone = substr(preg_replace('/\D+/', '', $chat['phone']), 0, 32); // column length
            if ($phone === '' || $alerts->isOwner($phone)) {
                continue;
            }
            $ids = array_filter(array_column($chat['messages'], 'id'));
            $known = $ids ? Message::whereIn('external_id', $ids)->pluck('external_id')->all() : [];
            $fresh = array_values(array_filter($chat['messages'], fn ($m) => empty($m['id']) || ! in_array($m['id'], $known, true)));
            if ($fresh === []) {
                continue;
            }
            usort($fresh, fn ($a, $b) => ($a['ts'] ?? 0) <=> ($b['ts'] ?? 0));
            $first = Carbon::createFromTimestamp($fresh[0]['ts'] ?? now()->timestamp);
            $last = Carbon::createFromTimestamp(end($fresh)['ts'] ?? now()->timestamp);

            $conv = Conversation::where('channel', 'whatsapp')->where('contact_phone', $phone)->first();
            if (! $conv) {
                $conv = new Conversation(['channel' => 'whatsapp', 'contact_phone' => $phone, 'contact_name' => $chat['name'] ?? null, 'contact_is_lid' => (bool) ($chat['lid'] ?? false), 'status' => 'closed', 'lead_stage' => 'new', 'unread' => 0]);
                $conv->forceFill(['imported_at' => now(), 'created_at' => $first, 'updated_at' => $last, 'last_message_at' => $last])->save();
            } elseif ($conv->last_message_at === null || $conv->last_message_at->lt($last)) {
                $conv->forceFill(['last_message_at' => $last])->saveQuietly();
            }
            $rows = array_map(fn ($m) => [
                'conversation_id' => $conv->id, 'role' => ! empty($m['from_me']) ? 'owner' : 'user', 'content' => $m['text'],
                'external_id' => $m['id'] ?? null, 'created_at' => Carbon::createFromTimestamp($m['ts'] ?? now()->timestamp),
            ], $fresh);
            Message::insert($rows);
            $chats++;
            $messages += count($rows);
        }

        $stats = Cache::get(self::STATS, ['chats' => 0, 'messages' => 0]);
        Cache::put(self::STATS, ['chats' => $stats['chats'] + $chats, 'messages' => $stats['messages'] + $messages, 'at' => now()->toIso8601String()], 86400 * 30);

        return ['chats' => $chats, 'messages' => $messages];
    }
}
