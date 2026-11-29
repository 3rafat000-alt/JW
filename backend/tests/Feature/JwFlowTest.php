<?php

namespace Tests\Feature;

use App\Application\Knowledge\KnowledgeIndexer;
use App\Domain\Assistant\Models\AssistantSetting;
use App\Domain\Conversation\Models\Conversation;
use App\Domain\Identity\Models\User;
use App\Domain\Knowledge\Models\KnowledgeDocument;
use App\Infrastructure\Retrieval\KeywordRetriever;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class JwFlowTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['jw.openrouter.key' => 'k', 'jw.bridge.secret' => 'sec']);
        AssistantSetting::current()->update(['whatsapp_number' => '+965 1234 5678']);
    }

    private function fakeLlm(string $text = 'أهلاً بكِ، كيف أساعدكِ؟'): void
    {
        Http::fake(['openrouter.ai/*' => Http::response(['choices' => [['message' => ['content' => $text]]]]), '*/send' => Http::response(['ok' => true])]);
    }

    public function test_web_chat_flow_stores_attribution_and_guardrails_reach_the_prompt(): void
    {
        $this->fakeLlm();
        $s = $this->postJson('/api/public/chat/sessions', ['utm' => ['source' => 'google', 'campaign' => 'c1'], 'gclid' => 'G123'])->assertCreated();
        $token = $s['session_token'];

        $r = $this->postJson("/api/public/chat/sessions/$token/messages", ['content' => 'أحتاج مساعدة'])->assertOk();
        $this->assertSame('أهلاً بكِ، كيف أساعدكِ؟', $r['reply']['content']);

        Http::assertSent(fn ($req) => str_contains($req['messages'][0]['content'], 'مساعدة آلية') && str_contains($req['messages'][0]['content'], 'لا تعدي بنتائج مضمونة'));
        $this->assertDatabaseHas('conversions', ['type' => 'chat_started', 'gclid' => 'G123']);
    }

    public function test_crisis_message_skips_llm_and_flags_conversation(): void
    {
        $this->fakeLlm();
        $token = $this->postJson('/api/public/chat/sessions')['session_token'];
        $r = $this->postJson("/api/public/chat/sessions/$token/messages", ['content' => 'أفكر أنتحر'])->assertOk();
        $this->assertStringContainsString('سلامتكِ', $r['reply']['content']);
        $this->assertTrue($r['handoff']['suggested']);
        Http::assertNothingSent();
        $this->assertStringContainsString('تنبيه أمان', Conversation::first()->notes);
    }

    public function test_human_takeover_stops_assistant_reply(): void
    {
        $this->fakeLlm();
        $token = $this->postJson('/api/public/chat/sessions')['session_token'];
        Conversation::first()->update(['human_controlled' => true]);
        $r = $this->postJson("/api/public/chat/sessions/$token/messages", ['content' => 'مرحبا'])->assertOk();
        $this->assertNull($r['reply']);
    }

    public function test_handoff_returns_whatsapp_link_with_ref_and_registers_conversion(): void
    {
        $this->fakeLlm();
        $token = $this->postJson('/api/public/chat/sessions', ['gclid' => 'G9'])['session_token'];
        $res = $this->postJson("/api/public/chat/sessions/$token/handoff", ['name' => 'سارة'])->assertOk();
        $this->assertStringStartsWith('https://wa.me/96512345678?text=', $res['whatsapp_url']);
        $this->assertStringContainsString(rawurlencode($res['ref_code']), $res['whatsapp_url']);
        $this->assertDatabaseHas('conversions', ['type' => 'whatsapp_click', 'gclid' => 'G9']);
    }

    public function test_whatsapp_incoming_links_web_session_by_ref_code_and_owner_message_takes_over(): void
    {
        $this->fakeLlm('تشرفنا');
        $token = $this->postJson('/api/public/chat/sessions', ['gclid' => 'GW'])['session_token'];
        $c = Conversation::first();

        $this->postJson('/api/whatsapp/incoming', ['from' => '96599990000@s.whatsapp.net', 'name' => 'منى', 'text' => "مرحباً {$c->ref_code}", 'message_id' => 'm1'], ['X-Bridge-Secret' => 'sec'])->assertStatus(202);

        $c->refresh();
        $this->assertSame('whatsapp', $c->channel);
        $this->assertSame('96599990000', $c->contact_phone);
        $this->assertDatabaseHas('conversions', ['conversation_id' => $c->id, 'type' => 'whatsapp_conversation', 'gclid' => 'GW']);
        $this->assertSame(1, Conversation::count());

        $this->postJson('/api/whatsapp/incoming', ['from' => '96599990000', 'text' => 'أنا الشيخة', 'message_id' => 'm2', 'from_me' => true], ['X-Bridge-Secret' => 'sec'])->assertStatus(202);
        $this->assertTrue($c->refresh()->human_controlled);
    }

    public function test_whatsapp_message_is_stored_without_ai_call_or_reply_unless_enabled(): void
    {
        $this->fakeLlm();
        $send = fn (string $id) => $this->postJson('/api/whatsapp/incoming', ['from' => '96599991111', 'text' => 'مرحبا', 'message_id' => $id], ['X-Bridge-Secret' => 'sec'])->assertStatus(202);

        $send('a1');
        $this->assertDatabaseHas('messages', ['external_id' => 'a1']);
        Http::assertNotSent(fn ($r) => str_contains($r->url(), 'openrouter.ai') || str_ends_with($r->url(), '/send'));

        config(['jw.whatsapp.auto_reply' => true]);
        $send('a2');
        Http::assertSent(fn ($r) => str_contains($r->url(), 'openrouter.ai'));
    }

    public function test_login_locks_per_ip_and_per_account(): void
    {
        $user = User::factory()->create(['password' => 'right-password']);
        $try = fn (string $pw, string $ip) => $this->withServerVariables(['REMOTE_ADDR' => $ip])->postJson('/api/admin/login', ['password' => $pw]);

        foreach (range(1, 5) as $i) {
            $try('wrong', '203.0.113.1')->assertStatus(422);
        }
        $try('right-password', '203.0.113.1')->assertStatus(429)->assertHeader('Retry-After');
        $try('right-password', '203.0.113.2')->assertOk();

        foreach (range(1, 20) as $i) {
            $try('wrong', '198.51.100.'.$i)->assertStatus(422);
        }
        $try('right-password', '203.0.113.3')->assertStatus(429);
        $this->artisan('jw:login-unlock')->assertSuccessful();
        $try('right-password', '203.0.113.3')->assertOk();
    }

    public function test_reseeding_does_not_reset_the_admin_password(): void
    {
        $this->seed();
        User::first()->update(['password' => 'rotated-password']);
        $this->seed();
        $this->assertTrue(\Illuminate\Support\Facades\Hash::check('rotated-password', User::first()->password));
        $this->assertSame(1, User::count());
    }

    public function test_every_admin_route_except_login_requires_sanctum(): void
    {
        $open = collect(\Illuminate\Support\Facades\Route::getRoutes())
            ->filter(fn ($r) => str_starts_with($r->uri(), 'api/admin') && ! in_array('auth:sanctum', $r->gatherMiddleware(), true))
            ->map->uri()->values()->all();
        $this->assertSame(['api/admin/login'], $open);
    }

    public function test_bridge_endpoint_rejects_bad_secret(): void
    {
        $this->postJson('/api/whatsapp/incoming', ['from' => '1', 'text' => 'x'], ['X-Bridge-Secret' => 'nope'])->assertForbidden();
    }

    public function test_admin_requires_auth_and_exports_google_ads_csv(): void
    {
        $this->getJson('/api/admin/stats')->assertUnauthorized();
        $this->fakeLlm();
        $this->postJson('/api/public/chat/sessions', ['gclid' => 'GX']);
        $c = Conversation::first();
        app(\App\Application\Tracking\TrackingService::class)->conversion($c, \App\Domain\Tracking\Enums\ConversionType::Booked, 50);

        Sanctum::actingAs(User::factory()->create());
        $csv = $this->get('/api/admin/conversions/export')->assertOk()->getContent();
        $this->assertStringContainsString('Google Click ID', $csv);
        $this->assertStringContainsString('GX', $csv);
        $this->assertStringContainsString('JW Booked', $csv);
        $this->getJson('/api/admin/stats')->assertOk()->assertJsonStructure(['totals', 'by_day', 'by_source']);
    }

    public function test_rag_retrieves_relevant_arabic_chunk_despite_diacritics_and_prefixes(): void
    {
        $d = KnowledgeDocument::create(['title' => 'مدة الجلسة', 'category' => 'faq', 'content' => 'الجلسة الواحدة تستغرق خمسةً وأربعين دقيقة عبر مكالمة صوتية.']);
        $d2 = KnowledgeDocument::create(['title' => 'الخصوصية', 'category' => 'policy', 'content' => 'جميع المحادثات سرّية ولا تُشارك مع أي طرف.']);
        foreach ([$d, $d2] as $x) {
            app(KnowledgeIndexer::class)->index($x);
        }
        $hits = app(KeywordRetriever::class)->search('كم تستغرق الجلسه؟');
        $this->assertSame($d->id, $hits[0]['id']);
    }

    public function test_assistant_settings_update_and_test_playground(): void
    {
        $this->fakeLlm('حاضر');
        Sanctum::actingAs(User::factory()->create());
        $cur = $this->getJson('/api/admin/assistant')->assertOk()->json();
        $cur['name'] = 'نور';
        $cur['rules'] = ['كوني مختصرة'];
        $this->putJson('/api/admin/assistant', $cur)->assertOk()->assertJsonPath('name', 'نور');
        $this->postJson('/api/admin/assistant/test', ['messages' => [['role' => 'user', 'content' => 'مرحبا']]])->assertOk()->assertJsonPath('reply', 'حاضر');
        Http::assertSent(fn ($r) => str_contains($r['messages'][0]['content'], 'كوني مختصرة'));
    }

    public function test_rag_handles_plural_price_and_single_letter_prefix(): void
    {
        $this->seed(\Database\Seeders\StarterKnowledgeSeeder::class);
        $r = app(KeywordRetriever::class);
        $this->assertSame('الأسعار', $r->search('كم سعر الجلسة', 1)[0]['title']);
        $this->assertSame('مرافقة التعافي من القطيعة والجفاء', $r->search('أشعر بجفاء من زوجي', 1)[0]['title']);
    }
}
