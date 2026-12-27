<?php

namespace App\Application\Conversation;

use App\Application\Notification\OwnerAlerts;
use App\Application\Tracking\TrackingService;
use App\Application\Tracking\WhatsappIntents;
use App\Domain\Conversation\Enums\Channel;
use App\Domain\Conversation\Enums\LeadStage;
use App\Domain\Conversation\Enums\Role;
use App\Domain\Conversation\Models\Conversation;
use App\Domain\Conversation\Models\Message;
use App\Domain\Tracking\Enums\ConversionType;
use App\Infrastructure\Llm\AiBudget;
use App\Infrastructure\WhatsApp\BridgeClient;
use App\Support\Deferred;
use Illuminate\Support\Facades\Cache;

/** يستقبل رسائل واتساب القادمة من الجسر المحلي ويربطها بمحادثة الويب عبر الرقم المرجعي. */
class WhatsappInbound
{
    public function __construct(
        private ConversationService $conversations,
        private TrackingService $tracking,
        private BridgeClient $bridge,
        private OwnerAlerts $alerts,
        private WhatsappIntents $intents,
    ) {}

    /** يجري أصلاً بعد إرسال الرد للجسر، فالأعمال الجانبية (تنبيه المالكة، كتابة الورقة) تُنفَّذ فيه مباشرة. */
    public function handle(string $from, ?string $name, string $text, ?string $externalId, bool $fromMe, bool $lid = false): void
    {
        Deferred::background(fn () => $this->process($from, $name, $text, $externalId, $fromMe, $lid));
    }

    public const RECENT = 'jw:wa_recent';

    /** آخر الرسائل الواردة من الجسر ونتيجة كل واحدة (للتشخيص في اللوحة). الرقم مخفي جزئياً. */
    public static function record(string $phone, string $outcome): void
    {
        $rows = Cache::get(self::RECENT, []);
        array_unshift($rows, ['at' => now()->toIso8601String(), 'phone' => '…'.substr($phone, -4), 'outcome' => $outcome]);
        Cache::put(self::RECENT, array_slice($rows, 0, 15), 86400 * 7);
    }

    /** With the AI off or its daily ceiling used up, a customer gets silence (and the owner an alert), not a canned text. */
    private function autoReply(): bool
    {
        return config('jw.whatsapp.auto_reply') && AiBudget::remaining() > 0;
    }

    private function process(string $from, ?string $name, string $text, ?string $externalId, bool $fromMe, bool $lid = false): void
    {
        $phone = substr(preg_replace('/\D+/', '', $from), 0, 32); // column length
        // رقم المالكة: تنبيهاتها وردودها ليست عميلة، إلا إن بدأت رسالتها بـ«تجربة» لتختبر المحادثة كعميلة.
        if ($this->alerts->isOwner($phone) && ! preg_match('/^\s*(تجربة|تجربه|test)\b/iu', $text)) {
            self::record($phone, 'owner_ignored');

            return;
        }
        if ($externalId && Message::where('external_id', $externalId)->exists()) {
            self::record($phone, 'duplicate');

            return;
        }
        self::record($phone, $fromMe ? 'owner_typed' : 'processed');

        $conv = Conversation::where('channel', Channel::Whatsapp->value)->where('contact_phone', $phone)->first();
        $isNew = false;

        if (! $conv && preg_match('/JW-[A-Z0-9]{6}/', $text, $m)) {
            $web = Conversation::where('ref_code', $m[0])->first();
            if ($web) {
                // نحتفظ بمحادثة الويب كما هي (إسناد الإعلان وتاريخها) ونجعلها محادثة واتساب.
                $web->update(['channel' => Channel::Whatsapp->value, 'contact_phone' => $phone, 'contact_is_lid' => $lid, 'contact_name' => $web->contact_name ?: $name]);
                $this->intents->claimForConversation($web);
                $conv = $web;
                $isNew = true;
            }
        }
        // الربط الخفي: نية واتساب سُجّلت من الموقع (بلا أي نص إضافي في رسالة الزائرة) تُطابَق بأحدث رسالة خلال 20 دقيقة.
        if (! $conv) {
            $intent = $this->intents->claimLatest();
            if ($intent && $intent->conversation_id) {
                $web = Conversation::find($intent->conversation_id);
                if ($web) {
                    $web->update(['channel' => Channel::Whatsapp->value, 'contact_phone' => $phone, 'contact_is_lid' => $lid, 'contact_name' => $web->contact_name ?: $name]);
                    $this->intents->attachGeo($web, $intent);
                    $conv = $web;
                    $isNew = true;
                }
            } elseif ($intent && $intent->visitor_id) {
                // نقرة مباشرة على واتساب بلا محادثة ويب: ننشئ المحادثة وننقل لها الموقع والاسم الأول من المتصفح.
                $conv = Conversation::create([
                    'channel' => Channel::Whatsapp->value,
                    'contact_phone' => $phone,
                    'contact_is_lid' => $lid,
                    'contact_name' => $name,
                    'attribution' => null,
                    'last_message_at' => now(),
                ])->refresh();
                $this->intents->attachGeo($conv, $intent);
                $this->intents->attachVisitorProfile($conv, $intent);
                $isNew = true;
            }
        }
        if (! $conv) {
            $conv = Conversation::create([
                'channel' => Channel::Whatsapp->value,
                'contact_phone' => $phone,
                'contact_is_lid' => $lid,
                'contact_name' => $name,
                'attribution' => null,
                'last_message_at' => now(),
            ])->refresh();
            $isNew = true;
        }

        // التولّي البشري لا يدوم للأبد: إن مرّت 12 ساعة على آخر ردّ منها وكتبت العميلة من جديد، يعود المساعد للردّ.
        if (! $fromMe && $conv->human_controlled) {
            $lastOwnerAt = $conv->messages()->where('role', Role::Owner->value)->reorder('id', 'desc')->value('created_at');
            if (! $lastOwnerAt || now()->parse($lastOwnerAt)->lt(now()->subHours(12))) {
                $conv->update(['human_controlled' => false]);
            }
        }

        if ($fromMe) {
            // كتبت الشيخة من هاتفها: يتوقف المساعد ويُسجَّل أنها تولّت.
            $this->conversations->addMessage($conv, Role::Owner, $text, $externalId);
            $conv->update(['human_controlled' => true, 'status' => 'open']);

            return;
        }

        $this->tracking->conversion($conv, ConversionType::WhatsappConversation);
        $this->conversations->advance($conv, LeadStage::HandedOff);
        $this->tracking->event('whatsapp_conversation', $conv);
        if (! $conv->events()->where('event', 'whatsapp_received')->exists()) {
            $this->tracking->event('whatsapp_received', $conv, ['text_preview' => mb_substr(trim($text), 0, 200)]);
        }

        $isNew ? $this->alerts->newCustomer($conv, $text) : $this->alerts->markUnanswered($conv);
        $out = $this->conversations->handleUserMessage($conv, $text, $externalId, $this->autoReply());
        if ($out['reply']) {
            $this->bridge->send($phone, $out['reply']->content, 15, (bool) $conv->contact_is_lid);
        }
    }
}
