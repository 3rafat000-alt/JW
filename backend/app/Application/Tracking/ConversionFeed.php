<?php

namespace App\Application\Tracking;

use App\Application\Conversation\CustomerProfile;
use App\Domain\Tracking\Enums\ConversionType;
use App\Domain\Tracking\Models\Conversion;
use App\Infrastructure\Retrieval\ArabicText;
use Illuminate\Support\Carbon;

/**
 * يبني صفوف الورقتين اللتين يكتبهما التطبيق في Google Sheets:
 *  - «السجل» بأعمدة ورقة المالكة (للقراءة، فيه أرقام الواتساب).
 *  - «Ads» بأعمدة قالب Google Ads بالضبط (بلا أي عمود زائد) ليقرأه الاستيراد المجدول.
 */
class ConversionFeed
{
    /** Google Ads يقبل نقرات حتى 90 يوماً. */
    private const WINDOW_DAYS = 90;

    /** ترتيب مهم: الأخصّ أولاً، وأول تطابق يحسم الخدمة. */
    private const SERVICES = [
        'إزالة السحر والتعويج' => ['سحر', 'تعويج', 'معمول', 'مسحور'],
        'التحصين من العين والحسد' => ['عين', 'حسد', 'تحصين', 'رقية'],
        'الكشف والاطلاع' => ['كشف', 'اطلاع'],
        'مرافقة التعافي من القطيعة' => ['قطيعة', 'جفاء', 'تعافي', 'هجر'],
        'استشارة العلاقات والتهدئة' => ['زوج', 'حبيب', 'طلاق', 'علاقة', 'خلاف', 'ارجع', 'رجوع'],
    ];

    /** الإحالات الفعلية فقط تدخل السجل؛ بدء المحادثة والتأهيل يبقيان في اللوحة (ضجيج لكل زائرة). @return array<int, ConversionType> */
    public function sheetTypes(): array
    {
        return [ConversionType::WhatsappClick, ConversionType::WhatsappConversation, ConversionType::BookingRequested, ConversionType::Booked, ConversionType::PaidCustomer];
    }

    /** @return array<int, string> */
    public function sheetTypeValues(): array
    {
        return array_map(fn (ConversionType $t) => $t->value, $this->sheetTypes());
    }

    /** ما يُستورد إلى Google Ads (نقرة واتساب تصل عبر وسم GTM مباشرة فلا تُكرَّر). @return array<int, ConversionType> */
    public function adsTypes(): array
    {
        return [ConversionType::WhatsappConversation, ConversionType::Booked, ConversionType::PaidCustomer];
    }

    /** @return array<int, string> */
    public function adsTypeValues(): array
    {
        return array_map(fn (ConversionType $t) => $t->value, $this->adsTypes());
    }

    /** @return array<int, string> أسماء الإجراءات كما تُنشأ في Google Ads */
    public function actionNames(): array
    {
        return array_map(fn (ConversionType $t) => $t->googleName(), $this->adsTypes());
    }

    public function windowStart(): Carbon
    {
        return now()->subDays(self::WINDOW_DAYS);
    }

    public function isAdsEligible(Conversion $c): bool
    {
        return in_array($c->type, $this->adsTypeValues(), true)
            && filled($c->gclid)
            && $c->occurred_at >= $this->windowStart();
    }

    /** @return array<int, string> */
    public function logHeader(): array
    {
        return [
            'اسم التحويل', 'وقت التحويل', 'معرّف الإعلان (GCLID)', 'رقم الواتساب', 'المرجع', 'المصدر', 'الخدمة', 'القيمة',
            'تصنيف الزبونة', 'عدد الدفعات', 'إجمالي المدفوع',
        ];
    }

    /** @return array<int, string> */
    public function logRow(Conversion $c): array
    {
        $conv = $c->conversation;
        $a = $conv?->attribution ?? [];
        $source = ! empty($a['source'])
            ? $a['source'].(! empty($a['campaign']) ? ' / '.$a['campaign'] : '')
            : ($conv?->channel === 'whatsapp' ? 'واتساب مباشر' : 'مباشر');
        $payments = ($conv?->conversions ?? collect())->where('type', ConversionType::Booked->value);
        $paymentsCount = $payments->count();
        $paidTotal = (float) $payments->sum('value');
        $class = $conv ? CustomerProfile::classFrom($conv, $paymentsCount) : 'visitor';

        return [
            ConversionType::from($c->type)->googleName(),
            $c->occurred_at->copy()->setTimezone($this->offset())->format('Y-m-d H:i:s'),
            (string) ($c->gclid ?? $c->wbraid ?? $c->gbraid ?? ''),
            (string) ($conv?->contact_phone ?? ''),
            (string) ($conv?->ref_code ?? ''),
            $source,
            $this->guessService($conv?->messages->where('role', 'user')->pluck('content')->implode(' ') ?? ''),
            $c->value !== null ? (string) $c->value : '',
            CustomerProfile::label($class),
            (string) $paymentsCount,
            $paidTotal > 0 ? (string) $paidTotal : '',
        ];
    }

    /** أعمدة قالب Google Ads حرفياً؛ أي عمود إضافي قد يُفشل الاستيراد. @return array<int, string> */
    public function adsHeader(): array
    {
        return ['Google Click ID', 'Conversion Name', 'Conversion Time', 'Conversion Value', 'Conversion Currency'];
    }

    /** الوقت بصيغة yyyy-MM-dd HH:mm:ss±hh:mm (فرق التوقيت صريح)، والعملة تُكتب فقط مع القيمة. @return array<int, string> */
    public function adsRow(Conversion $c, string $currency): array
    {
        $hasValue = $c->value !== null;

        return [
            (string) $c->gclid,
            ConversionType::from($c->type)->googleName(),
            $c->occurred_at->copy()->setTimezone($this->offset())->format('Y-m-d H:i:sP'),
            $hasValue ? (string) $c->value : '',
            $hasValue ? strtoupper($currency) : '',
        ];
    }

    /** '+0300' → '+03:00' */
    private function offset(): string
    {
        $o = (string) config('jw.timezone_offset', '+0000');

        return preg_match('/^([+-]\d{2}):?(\d{2})$/', $o, $m) ? $m[1].':'.$m[2] : '+00:00';
    }

    private function guessService(string $text): string
    {
        $t = ArabicText::normalize($text);
        foreach (self::SERVICES as $service => $words) {
            foreach ($words as $w) {
                if (str_contains($t, ArabicText::normalize($w))) {
                    return $service;
                }
            }
        }

        return 'غير محدد';
    }
}
