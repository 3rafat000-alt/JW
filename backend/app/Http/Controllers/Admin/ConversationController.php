<?php

namespace App\Http\Controllers\Admin;

use App\Application\Conversation\ConversationSearch;
use App\Application\Conversation\ConversationService;
use App\Application\Conversation\WhatsappInbound;
use App\Domain\Conversation\Models\Conversation;
use App\Http\Controllers\Controller;
use App\Http\Controllers\Public\WhatsappHistoryController;
use App\Http\Requests\Admin\ReplyRequest;
use App\Http\Requests\Admin\UpdateConversationRequest;
use App\Http\Resources\ConversationDetailResource;
use App\Http\Resources\ConversationResource;
use App\Infrastructure\WhatsApp\BridgeClient;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\QueryParameter;
use Dedoc\Scramble\Attributes\Response;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

#[Group('Admin - Conversations', description: 'Inbox for web and WhatsApp conversations, human takeover and replies.', weight: 8)]
class ConversationController extends Controller
{
    public function __construct(private ConversationService $service) {}

    #[Endpoint(title: 'List conversations', description: 'Inbox of conversations that have at least one message, newest activity first, 20 per page. Filter by `channel`, `status`, `segment` (new | potential | paid | old | vip | fake | unread | mine) and free-text `q` (contact name/phone, ref code, message text).')]
    #[Response(200, description: 'One page of conversations', type: 'array{data: array<int, array{id: int, channel: \'web\'|\'whatsapp\', status: string, lead_stage: string, contact_name: ?string, contact_phone: ?string, last_message_preview: string, last_message_at: ?string, unread: int, human_controlled: bool, ref_code: string}>, meta: array{current_page: int, last_page: int, total: int}}')]
    #[QueryParameter('channel', description: 'Filter by channel (`web` or `whatsapp`).', type: 'string', example: 'whatsapp')]
    #[QueryParameter('status', description: 'Filter by status (`open`, `waiting`, `closed`).', type: 'string', example: 'open')]
    #[QueryParameter('segment', description: 'Segment: new (within 48h, not progressed), potential (qualified/handed off, unpaid), paid, old (idle over 7 days, unpaid), vip, fake, unread, mine (human-controlled).', type: 'string', example: 'potential')]
    #[QueryParameter('q', description: 'Free-text search.', type: 'string', example: 'JW-K4P9QX')]
    #[QueryParameter('page', description: 'Page number (20 per page).', type: 'integer', example: 1)]
    public function index(Request $r, ConversationSearch $search)
    {
        $p = $search->paginate($r->only(['channel', 'status', 'segment', 'q', 'from', 'to']));

        return [
            'data' => ConversationResource::collection($p->getCollection())->resolve(),
            'meta' => ['current_page' => $p->currentPage(), 'last_page' => $p->lastPage(), 'total' => $p->total()],
        ];
    }

    #[Endpoint(title: 'Inbox counters per channel', description: 'Total and unread conversation counts for the web and WhatsApp inbox tabs (conversations with at least one message), plus the last incoming WhatsApp bridge events with their outcome (processed / owner_ignored / duplicate) for diagnosis.')]
    #[Response(200, description: 'Counters', type: 'array{web: array{total: int, unread: int}, whatsapp: array{total: int, unread: int}, recent_whatsapp: array<int, array{at: string, phone: string, outcome: string}>, segments: array<string, int>, history_import: ?array{chats: int, messages: int, at: string}}')]
    public function counts(Request $r)
    {
        $channel = in_array($r->query('channel'), ['web', 'whatsapp'], true) ? $r->query('channel') : null;
        $segments = [];
        foreach (ConversationSearch::SEGMENTS as $s) {
            $q = Conversation::query()->whereHas('messages');
            if ($channel) {
                $q->where('channel', $channel);
            }
            $segments[$s] = ConversationSearch::applySegment($q, $s)->count();
        }

        $row = fn (string $ch) => [
            'total' => Conversation::where('channel', $ch)->whereHas('messages')->count(),
            'unread' => Conversation::where('channel', $ch)->where('unread', '>', 0)->count(),
        ];

        return ['web' => $row('web'), 'whatsapp' => $row('whatsapp'), 'recent_whatsapp' => Cache::get(WhatsappInbound::RECENT, []), 'segments' => $segments, 'history_import' => Cache::get(WhatsappHistoryController::STATS)];
    }

    #[Endpoint(title: 'Get a conversation', description: 'Full conversation with messages, attribution, notes and the latest 30 tracking events. Marks it as read (`unread` = 0).')]
    public function show(Conversation $conversation)
    {
        $conversation->update(['unread' => 0]);

        return new ConversationDetailResource($conversation);
    }

    #[Endpoint(title: 'Reply as the owner', description: 'Stores an owner message, switches the conversation to human control and, for WhatsApp conversations, sends it through the bridge. 502 when the bridge is unreachable (the message stays stored).')]
    public function reply(ReplyRequest $r, Conversation $conversation, BridgeClient $bridge)
    {
        $sent = $this->service->ownerReply($conversation, $r->validated('content'), $bridge);
        abort_unless($sent, 502, 'تعذّر الإرسال عبر الجسر؛ تأكدي من اتصال واتساب.');

        return $this->show($conversation->refresh());
    }

    #[Endpoint(title: 'Take over a conversation', description: 'Sets `human_controlled = true`: the assistant stops answering.')]
    public function takeover(Conversation $conversation)
    {
        $conversation->update(['human_controlled' => true, 'agent_stage' => $conversation->channel === 'whatsapp' ? 'human_takeover' : 'human_review']);

        return new ConversationResource($conversation);
    }

    #[Endpoint(title: 'Release a conversation', description: 'Sets `human_controlled = false`: the assistant answers again.')]
    public function release(Conversation $conversation)
    {
        $conversation->update(['human_controlled' => false, 'agent_stage' => $conversation->agent_stage === 'human_takeover' || $conversation->agent_stage === 'human_review' ? null : $conversation->agent_stage]);

        return new ConversationResource($conversation);
    }

    #[Endpoint(title: 'Update conversation metadata', description: 'Partial update of status, lead stage, notes and contact name.')]
    public function update(UpdateConversationRequest $r, Conversation $conversation)
    {
        $conversation->update($r->validated());

        return new ConversationResource($conversation);
    }
}
