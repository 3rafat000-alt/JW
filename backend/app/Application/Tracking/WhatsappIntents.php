<?php

namespace App\Application\Tracking;

use App\Domain\Conversation\Models\Conversation;
use App\Domain\Tracking\Models\TrackingEvent;
use App\Domain\Tracking\Models\WhatsappIntent;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * ربط خفي بين زيارة الموقع ورسالة واتساب: عند نقر زر واتساب تُحفظ «نية» بمعرّف جلسة الموقع
 * والإحداثيات (إن سمحت الزائرة). وعند وصول أول رسالة من رقم واتساب غير معروف خلال النافذة الزمنية
 * تُطابَق النية الأحدث غير المستعملة وتُنسب المحادثة لجلسة الموقع — دون كتابة أي شيء في رسالة الزائر.
 */
class WhatsappIntents
{
    /** مدة صلاحية النية: يكفي لفتح واتساب وإرسال أول رسالة. */
    public const TTL_MINUTES = 20;

    public function __construct(private TrackingService $tracking) {}

    /**
     * تسجيل نية جديدة وربطها بمحادثة الموقع (إن وُجدت).
     *
     * @param  array{lat?:?float,lng?:?float,accuracy?:?int}  $geo
     * @param  array{first_name?:?string,nationality?:?string,gender?:?string}  $profile
     */
    public function open(?Conversation $c, ?string $visitorId = null, array $geo = [], ?string $pagePath = null, array $profile = []): WhatsappIntent
    {
        $this->prune();
        $lat = isset($geo['lat']) && is_numeric($geo['lat']) ? (float) $geo['lat'] : null;
        $lng = isset($geo['lng']) && is_numeric($geo['lng']) ? (float) $geo['lng'] : null;
        if (($lat === null || $lng === null) && $c) {
            $g = $this->geoFromConversation($c);
            $lat = $g['lat'] ?? null;
            $lng = $g['lng'] ?? null;
            $geo['accuracy'] = $g['accuracy'] ?? null;
        }

        // الاسم الأول والجنسية والجنس قد تكون سُجّلت قبل بدء المحادثة (مرتبطة بمعرّف المتصفح فقط)؛ نجلبهما من أحداث المتصفح.
        if ($visitorId && (empty($profile['first_name']) || empty($profile['nationality']) || empty($profile['gender']))) {
            $events = TrackingEvent::where('visitor_id', $visitorId)
                ->where('event', 'geolocation')
                ->orderByDesc('id')
                ->get();
            foreach (['first_name', 'nationality', 'gender'] as $field) {
                if (! empty($profile[$field])) {
                    continue;
                }
                $hit = $events->first(fn (TrackingEvent $e) => ! empty($e->params[$field]));
                if ($hit) {
                    $profile[$field] = $hit->params[$field];
                }
            }
        }

        // إن لم يتضمن كلام المحادثة اسماً، يُستفاد من الاسم الأول الذي كتبته الزائرة في نافذة القرب.
        if ($c && empty($c->contact_name) && ! empty($profile['first_name'])) {
            $c->forceFill(['contact_name' => mb_substr((string) $profile['first_name'], 0, 60)])->saveQuietly();
        }

        $intent = WhatsappIntent::create([
            'conversation_id' => $c?->id,
            'session_token' => $c?->session_token,
            'visitor_id' => $visitorId,
            'geo_lat' => $lat,
            'geo_lng' => $lng,
            'geo_accuracy' => $lat !== null && $lng !== null && isset($geo['accuracy']) ? (int) $geo['accuracy'] : null,
            'page_path' => $pagePath ? mb_substr($pagePath, 0, 200) : null,
            'created_at' => now(),
        ]);

        // الاسم الأول والجنسية والجنس الاختياريون يُحفظون كحدث تتبّع (لا تغيير على مخطط قاعدة البيانات).
        // إن لم تكن هناك محادثة بعد (نقرة مباشرة على واتساب) يُربط الحدث بمعرّف المتصفح ثم يُنقل للمحادثة عند وصول أول رسالة.
        $hasProfile = ! empty($profile['first_name']) || ! empty($profile['nationality']) || ! empty($profile['gender']);
        if ($hasProfile && ($c || $visitorId)) {
            $existing = TrackingEvent::where('event', 'geolocation')->where('params->target', 'profile');
            if ($c) {
                $existing->where('conversation_id', $c->id);
            } else {
                $existing->where('visitor_id', $visitorId)->whereNull('conversation_id');
            }
            if (! $existing->exists()) {
                $this->tracking->event('geolocation', $c, array_merge([
                    'target' => 'profile',
                    'source' => 'whatsapp_intent',
                ], array_filter([
                    'first_name' => $profile['first_name'] ?? null,
                    'nationality' => $profile['nationality'] ?? null,
                    'gender' => $profile['gender'] ?? null,
                ], fn ($v) => $v !== null && $v !== '')), $c?->session_token, null, $visitorId);
            }
        }

        return $intent;
    }

    /**
     * نقل الاسم الأول والجنسية والجنس من أحداث المتصفح إلى محادثة واتساب جديدة (نقرة مباشرة بلا محادثة ويب).
     * تُستدعى مرة واحدة عند إنشاء المحادثة من نية واتساب غير مرتبطة بمحادثة.
     */
    public function attachVisitorProfile(Conversation $c, WhatsappIntent $intent): void
    {
        $visitorId = $intent->visitor_id;
        if (! $visitorId) {
            return;
        }
        $events = TrackingEvent::where('visitor_id', $visitorId)
            ->where('event', 'geolocation')
            ->orderByDesc('id')
            ->get();
        $profile = [];
        foreach (['first_name', 'nationality', 'gender'] as $field) {
            $hit = $events->first(fn (TrackingEvent $e) => ! empty($e->params[$field]));
            if ($hit) {
                $profile[$field] = (string) $hit->params[$field];
            }
        }
        if (! $profile) {
            return;
        }
        if (! empty($profile['first_name'])) {
            $c->forceFill(['contact_name' => mb_substr($profile['first_name'], 0, 60)])->saveQuietly();
        }
        $this->tracking->event('geolocation', $c, array_merge([
            'target' => 'profile',
            'source' => 'whatsapp_intent',
        ], $profile), $c->session_token, null, $visitorId);
    }

    /** أحدث نية غير مستعملة خلال النافذة الزمنية — تُحجز ذرّيًا حتى لا تلتقطها رسالتان معًا. */
    public function claimLatest(): ?WhatsappIntent
    {
        return DB::transaction(function () {
            $intent = WhatsappIntent::whereNull('claimed_at')
                ->where('created_at', '>=', now()->subMinutes(self::TTL_MINUTES))
                ->orderByDesc('id')
                ->lockForUpdate()
                ->first();
            if (! $intent) {
                return null;
            }
            $intent->update(['claimed_at' => now()]);

            return $intent;
        });
    }

    /** عند استعمال المرجع الإعلاني ($ref) يدويًا: نيتها القريبة إن وُجدت تُعلَّم كمستعملة. */
    public function claimForConversation(Conversation $c): void
    {
        WhatsappIntent::where('conversation_id', $c->id)->whereNull('claimed_at')->update(['claimed_at' => now()]);
    }

    /** إرفاق حدث الموقع الجغرافي بالمحادثة إن كانت النية تحمل إحداثيات ولم يكن قد سُجّل بعد. */
    public function attachGeo(Conversation $c, WhatsappIntent $intent): void
    {
        if ($intent->geo_lat === null || $intent->geo_lng === null) {
            return;
        }
        $exists = TrackingEvent::where('conversation_id', $c->id)
            ->where('event', 'geolocation')
            ->get()
            ->contains(fn (TrackingEvent $e) => isset($e->params['geo_lat'], $e->params['geo_lng']));
        if ($exists) {
            return;
        }
        $this->tracking->event('geolocation', $c, [
            'target' => 'geolocation',
            'source' => 'whatsapp_intent',
            'geo_lat' => $intent->geo_lat,
            'geo_lng' => $intent->geo_lng,
            'geo_accuracy' => $intent->geo_accuracy,
        ], $c->session_token);
    }

    /** @return array{lat:?float,lng:?float,accuracy:?int} */
    public function geoFromConversation(Conversation $c): array
    {
        $hasGeo = fn (?TrackingEvent $e) => $e && isset($e->params['geo_lat'], $e->params['geo_lng']) && is_numeric($e->params['geo_lat']) && is_numeric($e->params['geo_lng']);
        $geoEvents = TrackingEvent::where('conversation_id', $c->id)->where('event', 'geolocation')->orderByDesc('id')->get();
        $ev = $geoEvents->first(fn (TrackingEvent $e) => $hasGeo($e));
        if (! $ev) {
            $visitorId = TrackingEvent::where('conversation_id', $c->id)->whereNotNull('visitor_id')->value('visitor_id');
            if ($visitorId) {
                $ev = TrackingEvent::where('visitor_id', $visitorId)->where('event', 'geolocation')->orderByDesc('id')->get()->first(fn (TrackingEvent $e) => $hasGeo($e));
            }
        }
        $p = $ev?->params ?? [];

        return [
            'lat' => isset($p['geo_lat']) && is_numeric($p['geo_lat']) ? (float) $p['geo_lat'] : null,
            'lng' => isset($p['geo_lng']) && is_numeric($p['geo_lng']) ? (float) $p['geo_lng'] : null,
            'accuracy' => isset($p['geo_accuracy']) ? (int) $p['geo_accuracy'] : null,
        ];
    }

    private function prune(): void
    {
        try {
            WhatsappIntent::where('created_at', '<', now()->subDays(2))->delete();
        } catch (Throwable) {
            // لا نُفشل التسجيل بسبب التنظيف.
        }
    }
}
