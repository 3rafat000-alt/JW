<?php

namespace App\Http\Controllers\Admin;

use App\Application\Assistant\AssistantReplier;
use App\Domain\Assistant\Models\AssistantSetting;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\TestAssistantRequest;
use App\Http\Requests\Admin\UpdateAssistantRequest;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;

#[Group('Admin - Assistant', description: 'Persona, behaviour and playground of the AI assistant.', weight: 6)]
class AssistantController extends Controller
{
    private const HIDDEN = ['id', 'created_at', 'updated_at'];

    #[Endpoint(title: 'Get assistant settings', description: 'Persona, tone, rules, model and WhatsApp hand-off settings of the assistant.')]
    #[Response(200, description: 'Current settings', type: 'array{name: string, persona_prompt: ?string, tone: ?string, greeting: ?string, disclosure: ?string, rules: array<int, string>, forbidden_topics: ?string, model: string, temperature: float, max_reply_chars: int, handoff_after_messages: int, auto_reply_enabled: bool, whatsapp_number: ?string, whatsapp_prefill: ?string}', examples: [['name' => 'نور', 'persona_prompt' => null, 'tone' => 'دافئة ومحترمة', 'greeting' => 'أهلاً بكِ', 'disclosure' => 'هذه مساعدة آلية', 'rules' => ['سؤال واحد في كل رد'], 'forbidden_topics' => null, 'model' => 'openrouter/free', 'temperature' => 0.6, 'max_reply_chars' => 500, 'handoff_after_messages' => 6, 'auto_reply_enabled' => true, 'whatsapp_number' => '+965 1234 5678', 'whatsapp_prefill' => 'مرحباً']])]
    public function show()
    {
        return AssistantSetting::current()->makeHidden(self::HIDDEN);
    }

    #[Endpoint(title: 'Update assistant settings', description: 'Replaces all editable settings. Server-side safety guardrails in the system prompt cannot be disabled through these settings.')]
    #[Response(200, description: 'Updated settings', type: 'array{name: string, persona_prompt: ?string, tone: ?string, greeting: ?string, disclosure: ?string, rules: array<int, string>, forbidden_topics: ?string, model: string, temperature: float, max_reply_chars: int, handoff_after_messages: int, auto_reply_enabled: bool, whatsapp_number: ?string, whatsapp_prefill: ?string}')]
    public function update(UpdateAssistantRequest $r)
    {
        $d = $r->validated();
        $d['rules'] = array_values(array_filter($d['rules'] ?? []));
        if (array_key_exists('owner_alert_number', $d)) {
            $d['owner_alert_number'] = preg_replace('/\D+/', '', (string) $d['owner_alert_number']) ?: null;
        }
        $s = AssistantSetting::current();
        $s->update($d);

        return $s->fresh()->makeHidden(self::HIDDEN);
    }

    #[Endpoint(title: 'Try the assistant (playground)', description: 'Runs the assistant against the given transcript and the knowledge base without saving anything. Rate limit: 20/min per IP.')]
    #[Response(200, description: 'Assistant reply and the knowledge chunks it used', type: 'array{reply: string, sources: array<int, array{id: int, title: string, score: float}>}', examples: [['reply' => 'يسعدني مساعدتكِ.', 'sources' => [['id' => 3, 'title' => 'الجلسات', 'score' => 1.8]]]])]
    public function test(TestAssistantRequest $r, AssistantReplier $replier)
    {
        $out = $replier->reply(AssistantSetting::current(), $r->validated('messages'), $r->validated('channel') ?? 'web');

        return ['reply' => $out['reply'], 'sources' => collect($out['sources'])->map(fn ($s) => ['id' => $s['id'], 'title' => $s['title'], 'score' => $s['score']])->values()];
    }
}
