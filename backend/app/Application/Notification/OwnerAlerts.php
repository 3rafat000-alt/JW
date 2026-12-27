<?php

namespace App\Application\Notification;

use App\Domain\Assistant\Models\AssistantSetting;
use App\Domain\Conversation\Models\Conversation;
use App\Domain\Tracking\Models\TrackingEvent;
use App\Infrastructure\WhatsApp\BridgeClient;
use App\Support\Deferred;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * تنبيهات المالكة على واتساب (رقمها المضبوط في إعدادات المساعدة) في حالتين فقط: زبونة جديدة، أو رسالة زبونة لم تردّ عليها المالكة خلال 60 ثانية.
 * وتنبيه الأمان الطارئ دائماً. الحجز واقتراحات الحملة إشعارات تطبيق فقط بلا واتساب.
 * تُرسل بعد إرسال الرد للزائرة فلا تؤخّر أي محادثة، ولا تُفشلها مهما حدث.
 */
class OwnerAlerts
{
    /** أقل فاصل بين تنبيهين لمحادثة واحدة (حتى لا يُغرقها سيل رسائل العميلة). */
    private const UNANSWERED_AFTER_SECONDS = 60;

    /** بعد هذه المدة من تنبيه سابق، تبدأ رسالة جديدة من الزبونة عدّاد الـ60 ثانية من جديد. */
    private const REALERT_AFTER_SECONDS = 1800;

    /**
     * مهلة طلب الإرسال إلى الجسر: الجسر يتأخّر عمداً مدة كتابة بشرية تصل إلى 6 ثوانٍ
     * (whatsapp-bridge/src/util.js: typingDelay) ثم يرسل عبر واتساب، فمهلة أقصر تقطع التنبيهات الطويلة قبل إرسالها.
     */
    private const BRIDGE_TIMEOUT_SECONDS = 20;

    public function __construct(private BridgeClient $bridge, private PushNotifier $push) {}

    public function number(): ?string
    {
        $n = preg_replace('/\D+/', '', (string) AssistantSetting::current()->owner_alert_number);

        return $n !== '' ? $n : null;
    }

    /** رسائل رقم التنبيهات نفسه تُتجاهل في الجسر: ليست عميلة، ولا نريد حلقة ردود. */
    public function isOwner(string $phone): bool
    {
        $n = $this->number();

        return $n !== null && preg_replace('/\D+/', '', $phone) === $n;
    }

    /** أسماء الأحداث كما تُعرض في رسالة وصول الزبونة على واتساب. */
    private const EVENT_TEXT = [
        'page_view' => 'فتحت الصفحة',
        'chat_open' => 'فتحت المحادثة',
        'chat_started' => 'كتبت للمساعدة',
        'cta_click' => 'نقرت زراً',
        'whatsapp_click' => 'ضغطت زر واتساب',
        'whatsapp_handoff' => 'انتقلت إلى واتساب',
        'whatsapp_received' => 'وصلت رسالتها إلى واتساب',
        'geolocation' => 'شاركت موقعها',
        'booking_ready' => 'طلبت استشارة',
    ];

    /**
     * زبونة جديدة على واتساب: تنبيه فوري أنيق للمالكة يتضمّن الإحداثيات (إن سمحت بها) ومسار حركتها على الموقع،
     * ولا تنبيه ثانٍ عن انتظار الرد في الدقيقة نفسها. المعلومات تُرسل هنا فقط — أي بعد وصول الزبونة فعلاً إلى واتساب.
     */
    public function newCustomer(Conversation $c, string $text): void
    {
        $c->forceFill(['unanswered_since' => now(), 'unanswered_alerted_at' => now()])->saveQuietly();
        $who = $c->contact_name ?: ('+'.$c->contact_phone);
        $preview = mb_substr(trim($text), 0, 90);
        $this->send('new'.$c->id, 86400 * 30, $this->arrivalText($c, $text),
            'messages', 'زبونة جديدة على واتساب', "{$who}: {$preview}", '/admin/conversations', 'new-'.$c->id);
    }

    /** رسالة وصول أنيقة: من هي، ماذا كتبت، أين موقعها (إن سمحت)، وماذا فعلت على الموقع قبل واتساب. */
    private function arrivalText(Conversation $c, string $text): string
    {
        $lines = [];
        $lines[] = 'وصلت زبونة جديدة على واتساب';
        $lines[] = 'الاسم: '.($c->contact_name ?: 'غير معروف');
        $lines[] = 'الرقم: +'.$c->contact_phone.($c->contact_is_lid ? ' (رقم مخفي من واتساب)' : '');
        $lines[] = 'المرجع: '.$c->ref_code;
        $lines[] = 'الرسالة: «'.mb_substr(trim($text), 0, 120).'»';

        // الإحداثيات والاختيارات: من أحداث السماح بالموقع داخل هذه المحادثة، أو من نفس جلسة المتصفح (visitor_id).
        $geoEvents = TrackingEvent::where('conversation_id', $c->id)->where('event', 'geolocation')->orderByDesc('id')->get();
        if ($geoEvents->isEmpty()) {
            $visitorId = TrackingEvent::where('conversation_id', $c->id)->whereNotNull('visitor_id')->value('visitor_id');
            if ($visitorId) {
                $geoEvents = TrackingEvent::where('visitor_id', $visitorId)->where('event', 'geolocation')->orderByDesc('id')->get();
            }
        }
        $geoParams = $geoEvents->map(fn ($e) => $e->params ?? [])->all();
        $gp = collect($geoParams)->first(fn ($p) => isset($p['geo_lat'], $p['geo_lng']) && is_numeric($p['geo_lat']) && is_numeric($p['geo_lng'])) ?? [];
        if (isset($gp['geo_lat'], $gp['geo_lng'])) {
            $lat = (float) $gp['geo_lat'];
            $lng = (float) $gp['geo_lng'];
            $acc = isset($gp['geo_accuracy']) ? ' (دقة ±'.$gp['geo_accuracy'].' م)' : '';
            $lines[] = '';
            $lines[] = "الموقع التقريبي: {$lat}, {$lng}{$acc}";
            $lines[] = "الموقع على Google Earth: https://earth.google.com/web/@{$lat},{$lng},0a,1500d,35y,0h,0t,0r";
        }
        $profile = [];
        foreach ($geoParams as $p) {
            if (empty($profile['first_name']) && ! empty($p['first_name'])) {
                $profile['first_name'] = (string) $p['first_name'];
            }
            if (empty($profile['nationality']) && ! empty($p['nationality'])) {
                $profile['nationality'] = (string) $p['nationality'];
            }
            if (empty($profile['gender']) && ! empty($p['gender'])) {
                $profile['gender'] = (string) $p['gender'];
            }
        }
        if ($profile) {
            $lines[] = '';
            if (! empty($profile['first_name'])) {
                $lines[] = 'الاسم الأول: '.$profile['first_name'];
            }
            if (! empty($profile['nationality'])) {
                $lines[] = 'الجنسية: '.$profile['nationality'];
            }
            if (! empty($profile['gender'])) {
                $lines[] = 'الجنس: '.($profile['gender'] === 'female' ? 'أنثى' : 'ذكر');
            }
        }

        // آخر 6 حركات على الموقع قبل وصولها لواتساب.
        $events = TrackingEvent::where('conversation_id', $c->id)
            ->whereIn('event', array_keys(self::EVENT_TEXT))
            ->orderBy('id')->get()->take(-6);
        if ($events->isNotEmpty()) {
            $lines[] = '';
            $lines[] = 'مسار زيارتها على الموقع:';
            foreach ($events as $e) {
                $ep = $e->params ?? [];
                $label = self::EVENT_TEXT[$e->event] ?? $e->event;
                if ($e->event === 'page_view' && ! empty($ep['page_path'])) {
                    $label .= ' '.$ep['page_path'];
                } elseif ($e->event === 'cta_click' && ! empty($ep['source'])) {
                    $label .= ' ('.$ep['source'].')';
                }
                $lines[] = '• '.($e->created_at?->format('H:i') ?? '—').' — '.$label;
            }
        } else {
            $lines[] = '';
            $lines[] = 'مسار زيارتها على الموقع: غير متوفر';
        }

        $a = $c->attribution ?? [];
        $source = trim((string) ($a['source'] ?? ''));
        $campaign = trim((string) ($a['campaign'] ?? ''));
        $term = trim((string) ($a['term'] ?? ''));
        if ($source !== '' || $campaign !== '' || $term !== '') {
            $lines[] = '';
            $lines[] = 'المصدر: '.($source !== '' ? $source : '—').($campaign !== '' ? ' · الحملة: '.$campaign : '').($term !== '' ? ' · الكلمة: '.$term : '');
        }

        return implode("\n", $lines);
    }

    /** رسالة من زبونة قائمة: يبدأ عدّاد 60 ثانية حتى تردّ المالكة (تنبيه واحد لكل انتظار). */
    public function markUnanswered(Conversation $c): void
    {
        if ($c->unanswered_since === null) {
            $c->forceFill(['unanswered_since' => now()])->saveQuietly();
        } elseif ($c->unanswered_alerted_at !== null && $c->unanswered_alerted_at->lt(now()->subSeconds(self::REALERT_AFTER_SECONDS))) {
            $c->forceFill(['unanswered_since' => now(), 'unanswered_alerted_at' => null])->saveQuietly();
        }
    }

    /** يُستدعى كل 10 ثوانٍ من المجدول: ينبّه المالكة على من لم تردّ عليها 60 ثانية. */
    public function sendDueUnanswered(): int
    {
        $sent = 0;
        $due = Conversation::where('channel', 'whatsapp')->whereNull('imported_at')->whereNull('unanswered_alerted_at')
            ->whereNotNull('unanswered_since')->where('unanswered_since', '<=', now()->subSeconds(self::UNANSWERED_AFTER_SECONDS))->get();
        foreach ($due as $c) {
            $c->forceFill(['unanswered_alerted_at' => now()])->saveQuietly();
            $last = $c->messages()->where('role', 'user')->reorder('id', 'desc')->value('content');
            $who = $c->contact_name ?: ('+'.$c->contact_phone);
            $preview = mb_substr(trim((string) $last), 0, 90);
            $this->send('due'.$c->id.'-'.$c->unanswered_since->timestamp, 3600, "رسالة بلا ردّ منذ دقيقة\nمن: {$who} ({$c->ref_code})\n«{$preview}»",
                'messages', 'رسالة بلا ردّ منذ دقيقة', "{$who}: {$preview}", '/admin/conversations', 'due-'.$c->id, false, true, false);
            $sent++;
        }

        return $sent;
    }

    /** @param  array{name:string,topic:string}  $booking */
    public function booking(Conversation $c, array $booking): void
    {
        $who = $booking['name'] ?: ($c->contact_name ?: 'زائرة');
        $topic = mb_substr($booking['topic'], 0, 120);
        $this->send('book'.$c->id, 3600, "استشارة جاهزة للتثبيت\n{$who} ({$c->ref_code})\n{$topic}",
            'bookings', 'استشارة جاهزة للتثبيت', "{$who}: {$topic}", '/admin/conversations', 'book-'.$c->id, false, false);
    }

    /** اقتراحات جديدة من وكيل الحملة بانتظار قبول المالكة (مرة كل ساعة كحدٍّ أقصى). */
    public function adsProposals(int $count): void
    {
        $this->send('ads'.now()->format('YmdH'), 3600, "وكيل الحملة: {$count} اقتراح جديد بانتظار قبولكِ",
            'ads', 'اقتراحات جديدة للحملة', "{$count} اقتراح بانتظار قبولكِ في لوحة الحملة", '/admin/ads', 'ads-proposals', false, false);
    }

    public function crisis(Conversation $c): void
    {
        $who = $c->contact_name ?: ($c->contact_phone ? '+'.$c->contact_phone : 'زائرة على الموقع');
        $this->send('crisis'.$c->id, 120, "تنبيه أمان عاجل\nوردت في محادثة {$who} ({$c->ref_code}) عبارات تستدعي تواصلاً بشرياً الآن.",
            'crisis', 'تنبيه أمان عاجل', "عبارات تستدعي تواصلاً بشرياً الآن: {$who}", '/admin/conversations', 'crisis-'.$c->id, true);
    }

    /** واتساب المالكة (إن ضُبط رقمها) + إشعار الدفع على أجهزتها، بحدّ واحد لكل حدث. */
    private function send(string $key, int $ttl, string $whatsappText, string $category, string $title, string $body, string $url, string $tag, bool $urgent = false, bool $whatsapp = true, bool $defer = true): void
    {
        try {
            if (! Cache::add('jw:alert:'.$key, 1, $ttl)) {
                return;
            }
            $this->push->notify($category, $title, $body, $url, $tag, $urgent);

            $to = $whatsapp ? $this->number() : null;
            if (! $to) {
                return;
            }
            $whatsappText .= "\n".rtrim((string) config('jw.frontend_url'), '/').'/admin/conversations';
            $deliver = function () use ($to, $whatsappText) {
                if (! $this->bridge->send($to, $whatsappText, self::BRIDGE_TIMEOUT_SECONDS)) {
                    Log::warning('owner_alert_not_sent', ['to_set' => true]);
                }
            };
            $defer ? Deferred::run($deliver) : $deliver();
        } catch (Throwable $e) {
            Log::warning('owner_alert_failed', ['error' => $e->getMessage()]);
        }
    }
}
