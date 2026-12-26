<?php

namespace App\Http\Controllers\Public;

use App\Application\Conversation\ConversationService;
use App\Application\Tracking\TrackingService;
use App\Domain\Assistant\Models\AssistantSetting;
use App\Domain\Conversation\Models\Conversation;
use App\Http\Controllers\Controller;
use App\Http\Requests\Public\HandoffRequest;
use App\Http\Requests\Public\SendMessageRequest;
use App\Http\Requests\Public\StartChatRequest;
use App\Http\Requests\Public\TrackEventRequest;
use App\Http\Resources\MessageResource;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;
use Illuminate\Support\Str;

#[Group('Public - Chat', description: 'Anonymous website chat widget. A visitor starts a session (receiving an opaque `session_token`), exchanges messages with the AI assistant and can be handed off to WhatsApp.', weight: 1)]
class ChatController extends Controller
{
    public function __construct(private ConversationService $service, private TrackingService $tracking) {}

    private function find(string $token): Conversation
    {
        // session_token is a uuid column: PostgreSQL errors on anything else
        abort_unless(Str::isUuid($token), 404);

        return Conversation::where('session_token', $token)->firstOrFail();
    }

    #[Endpoint(title: 'Start a chat session', description: 'Creates an anonymous web conversation, stores the campaign attribution (UTM / click ids) and returns the opaque `session_token` the widget must keep (e.g. in localStorage). Rate limit: 20/min per IP.')]
    #[Response(201, description: 'Session created', type: 'array{session_token: string, ref_code: string, greeting: ?string, messages: array<int, array{id: int, role: \'user\'|\'assistant\'|\'owner\', content: string, created_at: string}>}', examples: [['session_token' => '7c0a9a3e-6f1b-4d52-9d1e-1f6c2b8a4e10', 'ref_code' => 'JW-K4P9QX', 'greeting' => 'هلا وغلا يا هلا بكِ، أنا جواهر. تفضّلي وقولي لي شو اللي مضايقكِ.', 'messages' => []]])]
    public function start(StartChatRequest $r)
    {
        $d = $r->validated();
        $utm = $d['utm'] ?? [];
        $c = $this->service->startWeb([
            'source' => $utm['source'] ?? null, 'medium' => $utm['medium'] ?? null, 'campaign' => $utm['campaign'] ?? null,
            'term' => $utm['term'] ?? null, 'content' => $utm['content'] ?? null,
            'gclid' => $d['gclid'] ?? null, 'wbraid' => $d['wbraid'] ?? null, 'gbraid' => $d['gbraid'] ?? null,
            'landing_url' => $d['landing_url'] ?? null, 'referrer' => $d['referrer'] ?? null,
            'topic' => isset($d['topic']) ? trim(strip_tags($d['topic'])) : null,
        ]);
        $topic = $c->attribution['topic'] ?? null;

        return response()->json([
            'session_token' => $c->session_token, 'ref_code' => $c->ref_code,
            // الترحيب يعرف موضوع الصفحة ويبداها كجواهر بإفصاح هادئ غير مباشر (يُجب بالصدق عند السؤال المباشر فقط)
            'greeting' => $topic ? "هلا وغلا يا هلا بكِ 🤍 أنا جواهر. أراكِ تقرئين عن «{$topic}». احكي لي بكلامكِ وش اللي يصير معكِ، وأنا سامعتكِ." : AssistantSetting::current()->greeting,
            'messages' => [],
        ], 201);
    }

    #[Endpoint(title: 'Get a chat session', description: 'Returns the conversation status and message history for a session token (used to restore the widget after a page reload).')]
    #[Response(200, description: 'Session with history', type: 'array{session_token: string, ref_code: string, status: \'open\'|\'waiting\'|\'closed\', messages: array<int, array{id: int, role: \'user\'|\'assistant\'|\'owner\', content: string, created_at: string}>}', examples: [['session_token' => '7c0a9a3e-6f1b-4d52-9d1e-1f6c2b8a4e10', 'ref_code' => 'JW-K4P9QX', 'status' => 'open', 'messages' => [['id' => 12, 'role' => 'assistant', 'content' => 'أهلاً بكِ، كيف أساعدكِ؟', 'created_at' => '2026-11-22T09:30:00+00:00']]]])]
    #[Response(404, description: 'Unknown session token')]
    public function show(string $token)
    {
        $c = $this->find($token);

        return ['session_token' => $c->session_token, 'ref_code' => $c->ref_code, 'status' => $c->status,
            'messages' => MessageResource::collection($c->messages)->resolve()];
    }

    #[Endpoint(title: 'Handoff delivery status', description: 'Tells the widget whether the visitor\'s WhatsApp message from this web session actually arrived through the bridge (the conversation is matched to WhatsApp by the ref code in the sent text). Polled after opening wa.me.')]
    #[Response(200, description: 'Handoff delivery status', type: 'array{session_token: string, ref_code: string, channel: string, whatsapp_received: bool, received_at: ?string}', examples: [['session_token' => '7c0a9a3e-6f1b-4d52-9d1e-1f6c2b8a4e10', 'ref_code' => 'JW-K4P9QX', 'channel' => 'whatsapp', 'whatsapp_received' => true, 'received_at' => '2026-12-26T14:05:00+00:00']])]
    #[Response(404, description: 'Unknown session token')]
    public function handoffStatus(string $token)
    {
        $c = $this->find($token);
        $received = $c->channel === 'whatsapp';
        $receivedAt = $received
            ? $c->messages()->where('role', 'user')->orderBy('id')->value('created_at')
            : null;

        return [
            'session_token' => $c->session_token,
            'ref_code' => $c->ref_code,
            'channel' => $c->channel,
            'whatsapp_received' => $received,
            'received_at' => $receivedAt,
        ];
    }

    #[Endpoint(title: 'Send a visitor message', description: 'Stores the visitor message and, unless the owner has taken over the conversation, returns the assistant reply. `reply` is `null` when a human controls the conversation. A crisis/safety message bypasses the LLM and returns a fixed supportive reply with `handoff.suggested = true`. Rate limit: 30/min per IP.')]
    #[Response(200, description: 'Message stored (and assistant reply when applicable)', type: 'array{message: array{id: int, role: \'user\'|\'assistant\'|\'owner\', content: string, created_at: string}, reply: ?array{id: int, role: \'user\'|\'assistant\'|\'owner\', content: string, created_at: string}, handoff: array{suggested: bool, whatsapp_url: ?string, booking_ready: bool, ref_code: string}, status: string}', examples: [['message' => ['id' => 11, 'role' => 'user', 'content' => 'أحتاج مساعدة', 'created_at' => '2026-11-22T09:30:00+00:00'], 'reply' => ['id' => 12, 'role' => 'assistant', 'content' => 'أهلاً بكِ، كيف أساعدكِ؟', 'created_at' => '2026-11-22T09:30:00+00:00'], 'handoff' => ['suggested' => false, 'whatsapp_url' => null, 'booking_ready' => false, 'ref_code' => 'JW-K4P9QX'], 'status' => 'open']])]
    public function send(SendMessageRequest $r, string $token)
    {
        $c = $this->find($token);
        $out = $this->service->handleUserMessage($c, trim($r->validated('content')));
        $c->refresh();

        return [
            'message' => new MessageResource($out['message']),
            'reply' => $out['reply'] ? new MessageResource($out['reply']) : null,
            'handoff' => [
                'suggested' => $out['handoff_suggested'],
                'whatsapp_url' => $out['handoff_suggested'] ? $this->service->whatsappUrl($c) : null,
                'booking_ready' => $out['booking_ready'],
                'ref_code' => $c->ref_code,
            ],
            'status' => $c->status,
        ];
    }

    #[Endpoint(title: 'Hand off to WhatsApp', description: 'Registers a `whatsapp_handoff` event/conversion and returns a `wa.me` deep link carrying the conversation `ref_code`. Responds 422 when the owner\'s WhatsApp number is not configured. Rate limit: 10/min per IP.')]
    #[Response(200, description: 'WhatsApp deep link', type: 'array{whatsapp_url: string, ref_code: string}', examples: [['whatsapp_url' => 'https://wa.me/96512345678?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%20JW-K4P9QX', 'ref_code' => 'JW-K4P9QX']])]
    public function handoff(HandoffRequest $r, string $token)
    {
        $d = $r->validated();
        $c = $this->find($token);
        $url = $this->service->handoff($c, $d['name'] ?? null, $d['phone'] ?? null);
        abort_unless($url, 422, 'رقم واتساب غير مضبوط بعد.');

        return ['whatsapp_url' => $url, 'ref_code' => $c->ref_code];
    }

    #[Endpoint(title: 'Track a front-end event', description: 'Records an analytics event (page view, CTA click, ...). `params` is truncated to 20 keys. Rate limit: 120/min per IP.')]
    #[Response(200, description: 'Event recorded', type: 'array{ok: bool}', examples: [['ok' => true]])]
    public function event(TrackEventRequest $r)
    {
        $d = $r->validated();
        $c = isset($d['session_token']) ? Conversation::where('session_token', $d['session_token'])->first() : null;
        $this->tracking->event($d['event'], $c, array_slice($d['params'] ?? [], 0, 20, true), $d['session_token'] ?? null, null, $d['visitor_id'] ?? null);

        return ['ok' => true];
    }
}
