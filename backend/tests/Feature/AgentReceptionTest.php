<?php

namespace Tests\Feature;

use App\Application\Assistant\PromptBuilder;
use App\Application\Conversation\CustomerProfile;
use App\Application\Conversation\IntakeEngine;
use App\Application\Tracking\ConversionFeed;
use App\Application\Tracking\TrackingService;
use App\Domain\Assistant\Models\AssistantSetting;
use App\Domain\Conversation\Models\Conversation;
use App\Domain\Identity\Models\User;
use App\Domain\Tracking\Enums\ConversionType;
use App\Domain\Tracking\Models\TrackingEvent;
use App\Domain\Tracking\Models\WhatsappIntent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AgentReceptionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['jw.llm.key' => 'k', 'jw.bridge.secret' => 'sec', 'jw.outbound_enabled' => true]);
    }

    private function fakeLlm(string $text = 'حياكِ الله 🤍 وش اللي يضايقج؟'): void
    {
        Http::fake([
            'api.subq.ai/*' => Http::response(['choices' => [['message' => ['content' => $text]]]]),
            '*/send' => Http::response(['ok' => true]),
            '*/status' => Http::response(['state' => 'connected', 'phone' => '212787474293']),
        ]);
    }

    public function test_receptionist_prompt_and_intake_extraction_without_repeating_questions(): void
    {
        $this->fakeLlm();
        $token = $this->postJson('/api/public/chat/sessions', ['gclid' => 'G1'])->assertCreated()['session_token'];

        $m1 = 'اسمي مريم وعمري 34 ومن الكويت، زوجي بعيد عني من سنة وأبي أرجع المودة بيننا';
        $this->postJson("/api/public/chat/sessions/$token/messages", ['content' => $m1])->assertOk();

        $c = Conversation::firstOrFail();
        $this->assertSame('مريم', $c->intake['name'] ?? null);
        $this->assertSame(34, $c->intake['age'] ?? null);
        $this->assertSame('الكويت', $c->intake['country'] ?? null);
        $this->assertSame('الزوج', $c->intake['relation'] ?? null);
        $this->assertNotEmpty($c->intake['topic'] ?? null);
        $this->assertNotEmpty($c->intake['started_at'] ?? null);
        $this->assertNotEmpty($c->intake['goal'] ?? null);
        $this->assertNotEmpty($c->agent_stage);
        $this->assertStringContainsString('مريم', (string) $c->memory_summary);

        // أول رسالة: الموجّه يحمل هوية السكرتيرة + ملف الاستقبال
        Http::assertSent(fn ($req) => str_contains($req['messages'][0]['content'], 'سكرتيرة الاستقبال')
            && str_contains($req['messages'][0]['content'], 'ملف الاستقبال المحفوظ')
            && str_contains($req['messages'][0]['content'], 'اسم العميلة: مريم'));

        // رسالة ثانية بلا تكرار: الملف محفوظ كما هو
        $this->postJson("/api/public/chat/sessions/$token/messages", ['content' => 'شلون أبدأ معك؟'])->assertOk();
        $c->refresh();
        $this->assertSame('مريم', $c->intake['name']);
        $this->assertSame(34, $c->intake['age']);
        $this->assertSame('الكويت', $c->intake['country']);
    }

    public function test_intake_is_isolated_between_two_visitors(): void
    {
        $this->fakeLlm();
        $t1 = $this->postJson('/api/public/chat/sessions')->assertCreated()['session_token'];
        $t2 = $this->postJson('/api/public/chat/sessions')->assertCreated()['session_token'];

        $this->postJson("/api/public/chat/sessions/$t1/messages", ['content' => 'اسمي سارة ومن قطر وعندي خلاف مع زوجي'])->assertOk();
        $this->postJson("/api/public/chat/sessions/$t2/messages", ['content' => 'اسمي منى ومن الإمارات وأبي أرجع حبيبي'])->assertOk();

        $c1 = Conversation::where('session_token', $t1)->firstOrFail();
        $c2 = Conversation::where('session_token', $t2)->firstOrFail();
        $this->assertSame('سارة', $c1->intake['name']);
        $this->assertSame('قطر', $c1->intake['country']);
        $this->assertSame('منى', $c2->intake['name']);
        $this->assertSame('الإمارات', $c2->intake['country']);
    }

    public function test_hidden_whatsapp_intent_links_first_message_without_any_ref_in_text(): void
    {
        $this->fakeLlm();
        $s = $this->postJson('/api/public/chat/sessions', ['gclid' => 'GW'])->assertCreated();
        $token = $s['session_token'];
        $c = Conversation::firstOrFail();

        $this->postJson('/api/public/whatsapp-intent', [
            'session_token' => $token, 'geo_lat' => 24.7136, 'geo_lng' => 46.6753, 'geo_accuracy' => 120, 'page_path' => '/k/jalab-alhabib',
        ])->assertOk()->assertJsonPath('ok', true);
        $intent = WhatsappIntent::latest('id')->firstOrFail();
        $this->assertSame($c->id, $intent->conversation_id);
        $this->assertNull($intent->claimed_at);

        // أول رسالة واتساب بلا أي رمز مرجعي داخل النص
        $this->postJson('/api/whatsapp/incoming', ['from' => '96599990000', 'name' => 'مريم', 'text' => 'مرحبا الشيخة', 'message_id' => 'hidden-1'], ['X-Bridge-Secret' => 'sec'])->assertStatus(202);

        $c->refresh();
        $this->assertSame('whatsapp', $c->channel);
        $this->assertSame('96599990000', $c->contact_phone);
        $this->assertSame(1, Conversation::count());
        $this->assertNotNull($intent->refresh()->claimed_at);
        $this->assertDatabaseHas('conversions', ['conversation_id' => $c->id, 'type' => 'whatsapp_conversation', 'gclid' => 'GW']);
        $this->assertTrue(TrackingEvent::where('conversation_id', $c->id)->where('event', 'whatsapp_received')->exists());
        $this->assertTrue(TrackingEvent::where('conversation_id', $c->id)->where('event', 'geolocation')->exists());

        $hs = $this->getJson("/api/public/chat/sessions/$token/handoff-status")->assertOk();
        $hs->assertJsonPath('whatsapp_received', true);
    }

    public function test_payments_classify_first_buyer_then_vip_and_sum_total(): void
    {
        $this->fakeLlm();
        $token = $this->postJson('/api/public/chat/sessions', ['gclid' => 'GP'])->assertCreated()['session_token'];
        $c = Conversation::firstOrFail();
        $t = app(TrackingService::class);

        $t->recordManual($c, ConversionType::Booked, 100);
        $this->assertSame(1, $c->conversions()->where('type', 'booked')->count());
        $this->assertSame('first_buyer', CustomerProfile::classFrom($c->refresh(), 1));

        $t->recordManual($c, ConversionType::Booked, 50);
        $c->refresh();
        $this->assertSame(2, $c->conversions()->where('type', 'booked')->count());
        $this->assertContains('vip', $c->tags ?? []);
        $this->assertSame('vip', CustomerProfile::classFrom($c, 2));
        $this->assertDatabaseHas('conversions', ['conversation_id' => $c->id, 'type' => 'paid_customer', 'value' => 150]);

        $profile = app(CustomerProfile::class)->analyze($c);
        $this->assertSame(2, $profile['payments_count']);
        $this->assertEquals(150, $profile['paid_total']);
        $this->assertSame('زبونة VIP (دفعت أكثر من مرة)', $profile['class_label']);
        $this->assertCount(2, array_filter($profile['milestones'], fn ($m) => str_starts_with($m['key'], 'payment_')));

        // الكشف في الإدارة يعرض التصنيف
        Sanctum::actingAs(User::factory()->create());
        $this->getJson('/api/admin/conversations')
            ->assertOk()
            ->assertJsonPath('data.0.customer_class', 'vip')
            ->assertJsonPath('data.0.payments_count', 2);
        $detail = $this->getJson("/api/admin/conversations/{$c->id}")->assertOk();
        $detail->assertJsonPath('profile.class', 'vip');
    }

    public function test_sheet_feed_has_professional_columns_and_ads_template_stays_five(): void
    {
        $this->fakeLlm();
        $this->postJson('/api/public/chat/sessions', ['gclid' => 'GS'])->assertCreated();
        $c = Conversation::firstOrFail();
        app(TrackingService::class)->recordManual($c, ConversionType::Booked, 200);
        $conv = $c->conversions()->where('type', 'booked')->firstOrFail();
        $feed = app(ConversionFeed::class);
        $header = $feed->logHeader();

        $this->assertContains('تصنيف الزبونة', $header);
        $this->assertContains('عدد الدفعات', $header);
        $this->assertContains('إجمالي المدفوع', $header);
        $this->assertCount(11, $header);
        $row = $feed->logRow($conv->load('conversation.messages', 'conversation.conversions'));
        $this->assertCount(11, $row);
        $this->assertSame('مشترية — أول مرة', $row[8]);
        $this->assertSame('1', $row[9]);
        $this->assertSame('200', $row[10]);
        $this->assertCount(5, $feed->adsHeader());
        $this->assertCount(5, $feed->adsRow($conv, 'USD'));
    }

    public function test_prompt_builder_uses_receptionist_identity_and_intake(): void
    {
        $c = new Conversation(['intake' => ['name' => 'مريم', 'country' => 'الكويت', 'topic' => 'جلب الحبيب', 'completeness' => 50]]);
        $msgs = app(PromptBuilder::class)->build(AssistantSetting::current(), [], [['role' => 'user', 'content' => 'مرحبا']], 'web', null, $c->intake);
        $sys = $msgs[0]['content'];
        $this->assertStringContainsString('سكرتيرة الاستقبال لدى الشيخة نهلى آل شامان', $sys);
        $this->assertStringContainsString('ولستِ الشيخة نفسها', $sys);
        $this->assertStringContainsString('اسم العميلة: مريم', $sys);
        $this->assertStringContainsString('لا تسألي عن أي معلومة مذكورة فيه مرة أخرى', $sys);
        $this->assertStringNotContainsString('تكلّمين باسم الشيخة نهلى آل شامان وبصيغة المؤنث، وتعاملين كأنكِ أنتِ', $sys);
    }

    public function test_voice_admin_consent_recordings_and_enable_disable(): void
    {
        Storage::fake('local');
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/admin/voice')->assertOk()->assertJsonPath('enabled', false);

        // التفعيل بلا موافقة مرفوض
        $this->postJson('/api/admin/voice', ['enabled' => true])->assertStatus(422);

        // تسجيل الموافقة
        $this->postJson('/api/admin/voice', ['consent' => true, 'consent_by' => 'صاحبة الصوت'])->assertOk();
        $this->assertNotNull(AssistantSetting::current()->voice_consent_at);

        // التفعيل بلا تسجيلات مرفوض
        $this->postJson('/api/admin/voice', ['enabled' => true])->assertStatus(422);

        // رفع تسجيل
        $this->post('/api/admin/voice/recordings', ['file' => UploadedFile::fake()->create('sample.mp3', 20, 'audio/mpeg')], ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('ok', true);
        $this->getJson('/api/admin/voice')->assertJsonCount(1, 'recordings');

        // بلا مزوّد مهيّأ: التفعيل مرفوض برسالة واضحة
        $this->postJson('/api/admin/voice', ['enabled' => true])->assertStatus(422);

        // بعد تهيئة المزوّد: تفعيل وإيقاف
        config(['jw.voice.key' => 'test-key', 'jw.voice.voice_id' => 'voice-1']);
        $this->postJson('/api/admin/voice', ['enabled' => true])->assertOk()->assertJsonPath('enabled', true);
        $this->assertTrue((bool) AssistantSetting::current()->voice_enabled);
        $this->postJson('/api/admin/voice', ['enabled' => false])->assertOk()->assertJsonPath('enabled', false);
        $this->assertFalse((bool) AssistantSetting::current()->voice_enabled);

        // سحب الموافقة يوقف الصوت
        $this->postJson('/api/admin/voice/revoke')->assertOk()->assertJsonPath('status', 'revoked');
        $this->assertNull(AssistantSetting::current()->voice_consent_at);
    }

    public function test_agent_dashboard_endpoint_returns_real_metrics(): void
    {
        $this->fakeLlm();
        $token = $this->postJson('/api/public/chat/sessions', ['gclid' => 'GA'])->assertCreated()['session_token'];
        $this->postJson("/api/public/chat/sessions/$token/messages", ['content' => 'اسمي هدى ومن الكويت وأبي أرجع حبيبي'])->assertOk();
        $c = Conversation::firstOrFail();
        app(TrackingService::class)->recordManual($c, ConversionType::Booked, 100);

        Sanctum::actingAs(User::factory()->create());
        $r = $this->getJson('/api/admin/agent')->assertOk();
        $r->assertJsonStructure(['totals', 'intake', 'reply_quality', 'stages', 'top_topics', 'top_questions', 'needs_followup', 'knowledge_gaps', 'learning']);
        $this->assertSame(1, $r['totals']['conversations']);
        $this->assertSame(1, $r['totals']['buyers']);
        $this->assertSame(0, $r['totals']['vips']);
        $this->assertGreaterThan(0, $r['intake']['avg_completeness']);
        $this->assertNotEmpty($r['top_topics']);
    }
}
