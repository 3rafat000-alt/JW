<?php

namespace App\Application\Conversation;

use App\Domain\Conversation\Models\Conversation;
use App\Domain\Tracking\Models\Conversion;
use App\Domain\Tracking\Models\TrackingEvent;

/**
 * تحليل سلوك الزبونة وتصنيفها من بياناتنا المجمّعة (لا IP ولا بيانات خارجية):
 * زائرة ← متفاعلة ← مؤهّلة ← واصلة واتساب ← مشترية (أول مرة) ← زبونة VIP (دفعت مرتين أو أكثر).
 */
class CustomerProfile
{
    public const CLASS_LABELS = [
        'visitor' => 'زائرة',
        'engaged' => 'متفاعلة',
        'qualified' => 'مؤهّلة',
        'whatsapp' => 'واصلة عبر واتساب',
        'first_buyer' => 'مشترية — أول مرة',
        'vip' => 'زبونة VIP (دفعت أكثر من مرة)',
    ];

    /** خريطة صفحات الموقع → الاهتمامات (لتحليل ما فتحته الزبونة). */
    private const PAGE_TOPICS = [
        'jalab-alhabib' => 'جلب الحبيب',
        'awdat-alzawj' => 'جلب/رجوع الزوج',
        'awdat-almawadda' => 'عودة المودة',
        'sihr-altafriq' => 'سحر التفريق',
        'sihr-alzawj' => 'سحر الزوج',
        'albard-walihmal' => 'البرود والإهمال',
        'alsulh-bayn-alzawjayn' => 'الصلح بين الزوجين',
        'tafriq' => 'الخلافات الزوجية',
        'alqabool-walmahabba' => 'المودّة والقبول',
        'alfiraq-waltalaq' => 'الفراق والطلاق',
        'taateel-alzawaj' => 'تيسير الزواج',
        'alayn-walhasad' => 'العين والحسد',
        'alkawabees-walqalaq' => 'الكوابيس والقلق',
        'fak-alsihr' => 'فك السحر والعين',
        'alruqya-alshariya' => 'الرقية الشرعية',
        'rqm-alsheikha' => 'رقم الشيخة',
    ];

    private const TEXT_TOPICS = [
        'جلب الحبيب' => 'جلب الحبيب',
        'أرجع حبيبي' => 'جلب الحبيب',
        'ارجع حبيبي' => 'جلب الحبيب',
        'حبيبي' => 'جلب الحبيب',
        'حبيب' => 'جلب الحبيب',
        'زوجي' => 'العلاقات الزوجية',
        'زوج' => 'العلاقات الزوجية',
        'سحر' => 'السحر',
        'طلسم' => 'السحر',
        'تفريق' => 'سحر التفريق',
        'طلاق' => 'الفراق والطلاق',
        'زواج' => 'تيسير الزواج',
        'خطيب' => 'تيسير الزواج',
        'عين' => 'العين والحسد',
        'حسد' => 'العين والحسد',
        'كوابيس' => 'الكوابيس والقلق',
        'رقية' => 'الرقية الشرعية',
    ];

    public static function classFrom(Conversation $c, int $paymentsCount): string
    {
        if ($paymentsCount >= 2) {
            return 'vip';
        }
        if ($paymentsCount === 1) {
            return 'first_buyer';
        }
        if ($c->channel === 'whatsapp') {
            return 'whatsapp';
        }
        if (in_array($c->lead_stage, ['qualified', 'handed_off', 'booked'], true)) {
            return 'qualified';
        }
        if ($c->messages()->exists()) {
            return 'engaged';
        }

        return 'visitor';
    }

    public static function label(string $class): string
    {
        return self::CLASS_LABELS[$class] ?? $class;
    }

    /**
     * تحليل كامل: التصنيف، الدفعات، الإحداثيات، الصفحات، الاهتمامات، المحطات الزمنية، وملخص عربي.
     *
     * @return array{class:string,class_label:string,payments_count:int,paid_total:float,whatsapp_received:bool,whatsapp_received_at:?string,pages:array<int,string>,interests:array<int,string>,messages_count:int,events_count:int,geo:?array{lat:float,lng:float,accuracy:?int},first_name:?string,nationality:?string,gender:?string,milestones:array<int,array{key:string,label:string,at:string}>,summary:string}
     */
    public function analyze(Conversation $c): array
    {
        $payments = Conversion::where('conversation_id', $c->id)->where('type', 'booked')->orderBy('occurred_at')->get();
        $paymentsCount = $payments->count();
        $paidTotal = (float) $payments->sum('value');
        $class = self::classFrom($c, $paymentsCount);

        $events = TrackingEvent::where('conversation_id', $c->id)->orderBy('id')->get();
        $pages = $events->where('event', 'page_view')
            ->map(fn (TrackingEvent $e) => (string) ($e->params['page_path'] ?? ''))->filter()->unique()->values()->toBase();
        $landingPath = parse_url((string) ($c->attribution['landing_url'] ?? ''), PHP_URL_PATH);
        if ($landingPath) {
            $pages = $pages->prepend($landingPath)->unique()->values();
        }

        $interests = [];
        foreach ($pages as $p) {
            foreach (self::PAGE_TOPICS as $slug => $topic) {
                if (str_contains($p, $slug) && ! in_array($topic, $interests, true)) {
                    $interests[] = $topic;
                }
            }
        }
        $userMessages = $c->messages()->where('role', 'user')->get(['content', 'created_at']);
        $userText = $userMessages->pluck('content')->implode(' ');
        foreach (self::TEXT_TOPICS as $word => $topic) {
            if (mb_stripos($userText, $word) !== false && ! in_array($topic, $interests, true)) {
                $interests[] = $topic;
            }
        }

        $waEvent = $events->first(fn (TrackingEvent $e) => in_array($e->event, ['whatsapp_received', 'whatsapp_conversation'], true));
        $waConversion = Conversion::where('conversation_id', $c->id)->where('type', 'whatsapp_conversation')->first();
        $waAt = $waEvent?->created_at ?? $waConversion?->occurred_at ?? ($c->channel === 'whatsapp' ? $c->last_message_at : null);

        $geoEvent = $events->first(fn (TrackingEvent $e) => $e->event === 'geolocation' && isset($e->params['geo_lat'], $e->params['geo_lng']));
        $geo = $geoEvent ? [
            'lat' => (float) $geoEvent->params['geo_lat'],
            'lng' => (float) $geoEvent->params['geo_lng'],
            'accuracy' => isset($geoEvent->params['geo_accuracy']) ? (int) $geoEvent->params['geo_accuracy'] : null,
        ] : null;

        // الاسم الأول والجنسية والجنس اختيارية، تُقرأ من أحداث السماح بالموقع داخل المحادثة.
        $firstName = null;
        $nationality = null;
        $gender = null;
        foreach ($events->where('event', 'geolocation') as $ge) {
            $gp = $ge->params ?? [];
            if ($firstName === null && ! empty($gp['first_name'])) {
                $firstName = (string) $gp['first_name'];
            }
            if ($nationality === null && ! empty($gp['nationality'])) {
                $nationality = (string) $gp['nationality'];
            }
            if ($gender === null && ! empty($gp['gender'])) {
                $gender = (string) $gp['gender'];
            }
        }

        $milestones = [];
        $add = function (string $key, string $label, $at) use (&$milestones) {
            if ($at) {
                $milestones[] = ['key' => $key, 'label' => $label, 'at' => $at->toIso8601String()];
            }
        };
        $add('visited', 'زيارة الموقع', $c->created_at);
        $add('chat', 'أول رسالة للمساعدة', $userMessages->first()?->created_at);
        $add('whatsapp', 'أول رسالة واتساب وصلت', $waAt);
        $add('payment_1', 'أول دفعة', $payments->get(0)?->occurred_at);
        $add('payment_2', 'الدفعة الثانية — أصبحت VIP', $payments->get(1)?->occurred_at);

        $summary = $this->summary($c, $class, $paymentsCount, $paidTotal, $pages->all(), $interests, $userMessages->count(), $waAt, $geo, $firstName, $nationality, $gender);

        return [
            'class' => $class,
            'class_label' => self::label($class),
            'payments_count' => $paymentsCount,
            'paid_total' => $paidTotal,
            'whatsapp_received' => $waAt !== null,
            'whatsapp_received_at' => $waAt?->toIso8601String(),
            'pages' => $pages->all(),
            'interests' => $interests,
            'messages_count' => $userMessages->count(),
            'events_count' => $events->count(),
            'geo' => $geo,
            'first_name' => $firstName,
            'nationality' => $nationality,
            'gender' => $gender,
            'milestones' => $milestones,
            'summary' => $summary,
        ];
    }

    /**
     * @param  array<int,string>  $pages
     * @param  array<int,string>  $interests
     * @param  ?array{lat:float,lng:float,accuracy:?int}  $geo
     */
    private function summary(Conversation $c, string $class, int $paymentsCount, float $paidTotal, array $pages, array $interests, int $messagesCount, $waAt, ?array $geo, ?string $firstName = null, ?string $nationality = null, ?string $gender = null): string
    {
        $parts = [];
        $a = $c->attribution ?? [];
        if (! empty($a['source'])) {
            $parts[] = 'دخلت من '.$a['source'].(! empty($a['campaign']) ? ' / '.$a['campaign'] : '');
        } else {
            $parts[] = 'دخلت مباشرة';
        }
        if ($pages) {
            $parts[] = 'فتحت '.count($pages).' صفحة: '.implode('، ', array_slice($pages, 0, 4));
        }
        if ($interests) {
            $parts[] = 'الاهتمام الظاهر: '.implode('، ', array_slice($interests, 0, 4));
        }
        if ($messagesCount > 0) {
            $parts[] = 'أرسلت '.$messagesCount.' رسالة للمساعدة';
        }
        $parts[] = $waAt ? 'وصلت أول رسالة واتساب '.$waAt->format('H:i') : 'لم تصل بعد إلى واتساب';
        if ($geo) {
            $parts[] = 'شاركت موقعها (' . $geo['lat'] . ', ' . $geo['lng'] . ')';
        }
        if ($firstName) {
            $parts[] = 'الاسم الأول: '.$firstName;
        }
        if ($nationality) {
            $parts[] = 'الجنسية: '.$nationality;
        }
        if ($gender) {
            $parts[] = 'الجنس: '.($gender === 'female' ? 'أنثى' : 'ذكر');
        }
        if ($paymentsCount > 0) {
            $parts[] = 'الدفعات: '.$paymentsCount.' (الإجمالي '.$paidTotal.')';
        }

        return implode(' · ', $parts).' · التصنيف: '.self::label($class);
    }
}
