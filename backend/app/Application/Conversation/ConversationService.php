<?php

namespace App\Application\Conversation;

use App\Application\Assistant\AssistantReplier;
use App\Application\Notification\OwnerAlerts;
use App\Application\Notification\PushNotifier;
use App\Application\Tracking\TrackingService;
use App\Application\Tracking\WhatsappIntents;
use App\Domain\Assistant\Models\AssistantSetting;
use App\Domain\Conversation\Enums\Channel;
use App\Domain\Conversation\Enums\LeadStage;
use App\Domain\Conversation\Enums\Role;
use App\Domain\Conversation\Models\Conversation;
use App\Domain\Conversation\Models\Message;
use App\Domain\Tracking\Enums\ConversionType;
use App\Infrastructure\WhatsApp\BridgeClient;
use Illuminate\Support\Str;

class ConversationService
{
    /** عبارات تعني طلب الحجز صراحةً: نسجّل الحجز حتى لو نسي النموذج الوسم الخفي. */
    private const BOOKING_INTENT = ['احجز', 'أحجز', 'حجز', 'موعد', 'ابي استشارة', 'أبي استشارة', 'بدي استشارة', 'أريد استشارة', 'ابغى استشارة', 'أبغى استشارة'];

    private const INTENT = ['واتساب', 'احجز', 'حجز', 'موعد', 'جلسه', 'جلسة', 'سعر', 'كم تكلف', 'اتواصل', 'أتواصل', 'الشيخة'];

    public function __construct(
        private AssistantReplier $replier,
        private TrackingService $tracking,
        private OwnerAlerts $alerts,
        private WhatsappIntents $intents,
        private IntakeEngine $intake,
    ) {}

    public function startWeb(array $attribution): Conversation
    {
        $c = Conversation::create([
            'channel' => Channel::Web->value,
            'session_token' => (string) Str::uuid(),
            'attribution' => array_filter($attribution) ?: null,
            'last_message_at' => now(),
        ]);
        $this->tracking->event('chat_open', $c);

        return $c;
    }

    public function addMessage(Conversation $c, Role $role, string $content, ?string $externalId = null): Message
    {
        $m = $c->messages()->create(['role' => $role->value, 'content' => $content, 'external_id' => $externalId]);
        $c->forceFill([
            'last_message_at' => now(),
            'unread' => $role === Role::User ? $c->unread + 1 : $c->unread,
        ] + ($role === Role::Owner ? ['unanswered_since' => null, 'unanswered_alerted_at' => null] : []))->save(); // ردّت المالكة: لا انتظار

        return $m;
    }

    /**
     * رد المالكة من لوحة التحكم: يحفظ الرسالة، يضع المحادثة تحت إدارتها، ويرسلها عبر الجسر إن كانت واتساب.
     *
     * @return bool false إذا فشل الإرسال عبر واتساب (الرسالة تبقى محفوظة)
     */
    public function ownerReply(Conversation $c, string $content, BridgeClient $bridge): bool
    {
        $this->addMessage($c, Role::Owner, $content);
        $c->update(['human_controlled' => true, 'status' => 'open', 'agent_stage' => $c->channel === 'whatsapp' ? 'human_takeover' : 'human_review']);
        // زائرة الموقع تركت الدردشة غالباً: ننبّه جهازها بإشعار يفتح محادثتها عند العودة
        if ($c->channel !== 'whatsapp') {
            app(PushNotifier::class)->notifyVisitor($c, 'الشيخة ردت عليكِ 🤍', mb_substr($content, 0, 120), '/?s='.$c->session_token);
        }

        return $c->channel !== 'whatsapp' || ! $c->contact_phone || $bridge->send($c->contact_phone, $content, 15, (bool) $c->contact_is_lid);
    }

    public function advance(Conversation $c, LeadStage $to): void
    {
        // محادثة أُنشئت للتو قد لا تحمل قيمة الافتراضي من القاعدة بعد: نعتبرها «جديدة».
        $current = LeadStage::tryFrom((string) $c->lead_stage) ?? LeadStage::New;
        if (in_array($current, [LeadStage::Closed, LeadStage::Lost], true)) {
            return;
        }
        if ($to->rank() > $current->rank()) {
            $c->update(['lead_stage' => $to->value]);
        }
    }

    /**
     * يعالج رسالة سائلة: يحفظها، ويردّ المساعد إن لم تتولَّ الشيخة المحادثة.
     *
     * @return array{message:Message, reply:?Message, handoff_suggested:bool, crisis:bool, booking_ready:bool}
     */
    public function handleUserMessage(Conversation $c, string $text, ?string $externalId = null, bool $allowAi = true): array
    {
        $s = AssistantSetting::current();
        $first = ! $c->messages()->where('role', Role::User->value)->exists();
        $message = $this->addMessage($c, Role::User, $text, $externalId);
        // محرّك الاستقبال: يستخرج ما ذكرته الزبونة صراحةً (الاسم، الموضوع، من متى، الهدف…) ويحفظه في ملفها.
        $intake = $this->intake->process($c, $text);

        if ($first) {
            $this->advance($c, LeadStage::Engaged);
            $this->tracking->event('chat_started', $c);
            $this->tracking->conversion($c, ConversionType::ChatStarted);
        }

        $userCount = $c->messages()->where('role', Role::User->value)->count();
        $intent = collect(self::INTENT)->contains(fn ($w) => mb_stripos($text, $w) !== false);
        $suggest = $intent || $userCount >= $s->handoff_after_messages;

        $crisis = $this->replier->isCrisis($text);
        if ($crisis) {
            $c->update(['status' => 'waiting', 'notes' => trim(($c->notes ?? '')."\n[تنبيه أمان] ".now()->format('Y-m-d H:i').' — ورد في المحادثة ما يستدعي تواصلاً بشرياً عاجلاً.')]);
            $suggest = true;
            $this->alerts->crisis($c);
        }

        $reply = null;
        $bookingReady = false;
        if ($allowAi && ! $c->human_controlled && $s->auto_reply_enabled) {
            $history = $c->messages()->reorder('id', 'desc')->take(14)->get()->reverse()
                ->map(fn ($m) => ['role' => $m->role === 'user' ? 'user' : 'assistant', 'content' => $m->content])->values()->all();
            $out = $this->replier->reply($s, $history, (string) $c->channel, $c->attribution['topic'] ?? null, $intake);
            $reply = $this->addMessage($c, Role::Assistant, $out['reply']);
            if ($out['fallback']) {
                $suggest = true;
            }
            $booking = $out['booking'] ?? ($this->wantsBooking($text) && ! $out['fallback'] ? ['name' => '', 'topic' => $this->firstProblem($c)] : null);
            if ($booking !== null) {
                $bookingReady = true;
                $suggest = true;
                $this->registerBooking($c, $booking);
            }
        } else {
            $c->update(['status' => 'waiting']);
        }

        if ($suggest) {
            $this->advance($c, LeadStage::Qualified);
            $this->tracking->conversion($c, ConversionType::QualifiedLead);
        }

        // تحديث مرحلة الاستقبال المحفوظة بحسب القناة والبيانات المجموعة والجاهزية للتحويل.
        $c->refresh();
        $c->update(['agent_stage' => $this->intake->stageAfter($c, $intake, $suggest, $bookingReady)]);

        return ['message' => $message, 'reply' => $reply, 'handoff_suggested' => $suggest, 'crisis' => $crisis, 'booking_ready' => $bookingReady];
    }

    private function wantsBooking(string $text): bool
    {
        return collect(self::BOOKING_INTENT)->contains(fn ($w) => mb_stripos($text, $w) !== false);
    }

    /** أول ما كتبته الزبونة (غالباً مشكلتها) كملخص حين لا يوفّر النموذج ملخصاً. */
    private function firstProblem(Conversation $c): string
    {
        return mb_substr((string) $c->messages()->where('role', Role::User->value)->orderBy('id')->value('content'), 0, 200);
    }

    /**
     * استشارة جاهزة للتثبيت: تحفظ الاسم وملخص المشكلة للشيخة وتسجّل التحويل مرة واحدة لكل محادثة.
     *
     * @param  array{name:string,topic:string}  $booking
     */
    private function registerBooking(Conversation $c, array $booking): void
    {
        $note = '[طلب استشارة '.now()->format('Y-m-d H:i').'] '.($booking['topic'] ?: 'بلا ملخص');
        $c->update([
            'contact_name' => $c->contact_name ?: ($booking['name'] ?: null),
            'notes' => trim(($c->notes ?? '')."\n".$note),
        ]);
        $this->advance($c, LeadStage::Qualified);
        $this->alerts->booking($c, $booking);
        $this->tracking->event('booking_ready', $c, ['ref_code' => $c->ref_code]);
        $this->tracking->conversion($c, ConversionType::BookingRequested);
    }

    public function whatsappUrl(Conversation $c, ?AssistantSetting $s = null): ?string
    {
        $s ??= AssistantSetting::current();
        $number = preg_replace('/\D+/', '', (string) $s->whatsapp_number);
        if (! $number) {
            return null;
        }
        $text = str_replace('{ref}', $c->ref_code, $s->whatsapp_prefill ?: 'رقمي المرجعي: {ref}');

        return 'https://wa.me/'.$number.'?text='.rawurlencode($text);
    }

    public function handoff(Conversation $c, ?string $name, ?string $phone): ?string
    {
        $c->update(array_filter(['contact_name' => $name, 'contact_phone' => $phone ? preg_replace('/\D+/', '', $phone) : null]));
        $this->advance($c, LeadStage::HandedOff);
        $this->tracking->event('whatsapp_handoff', $c);
        $this->tracking->conversion($c, ConversionType::WhatsappClick);
        $c->update(['agent_stage' => $c->channel === 'whatsapp' ? 'waiting_for_sheikha' : 'whatsapp_handoff']);

        // نية واتساب خفية: أول رسالة واردة من رقم جديد خلال 20 دقيقة تُربط بهذه المحادثة تلقائياً.
        $visitorId = \App\Domain\Tracking\Models\TrackingEvent::where('conversation_id', $c->id)->whereNotNull('visitor_id')->orderByDesc('id')->value('visitor_id');
        $this->intents->open($c, $visitorId ? (string) $visitorId : null, [], null);

        return $this->whatsappUrl($c);
    }
}
