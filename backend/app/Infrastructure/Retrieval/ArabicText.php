<?php

namespace App\Infrastructure\Retrieval;

/** تطبيع النص العربي للبحث: إزالة التشكيل وتوحيد الحروف وتقطيع الكلمات. */
class ArabicText
{
    private const STOP = ['في', 'من', 'على', 'الى', 'إلى', 'عن', 'ما', 'هل', 'هذا', 'هذه', 'ذلك', 'التي', 'الذي', 'كان', 'انا', 'أنا', 'انت', 'أنت', 'لا', 'نعم', 'مع', 'او', 'أو', 'ثم', 'قد', 'لقد', 'كل', 'بعد', 'قبل', 'اذا', 'إذا', 'لي', 'لكن'];

    public static function normalize(string $s): string
    {
        $s = preg_replace('/[\x{064B}-\x{065F}\x{0670}\x{0640}]/u', '', $s);
        $s = strtr($s, ['أ' => 'ا', 'إ' => 'ا', 'آ' => 'ا', 'ى' => 'ي', 'ة' => 'ه', 'ؤ' => 'و', 'ئ' => 'ي']);
        $s = mb_strtolower($s);

        return trim(preg_replace('/[^\p{L}\p{N}\s]+/u', ' ', $s));
    }

    /** مرادفات شائعة تُضاف إلى الاستعلام فقط (جموع التكسير لا يحلّها التقطيع). */
    private const SYNONYMS = [
        'سعر' => ['اسعار', 'تكلفه', 'تكاليف', 'ثمن', 'مبلغ'],
        'تكلفه' => ['اسعار', 'سعر', 'ثمن'],
        'ثمن' => ['اسعار', 'سعر'],
        'موعد' => ['جلسه', 'تواصل'],
        'حجز' => ['جلسه', 'موعد'],
        'سحر' => ['تحصين', 'رقيه'],
        'حسد' => ['تحصين', 'رقيه'],
        'حصن' => ['تحصين'],
        'جفاء' => ['قطيعه'],
        'خلاف' => ['علاقات', 'استشاره'],
    ];

    /** @return string[] */
    public static function expand(array $tokens): array
    {
        $out = $tokens;
        foreach ($tokens as $t) {
            foreach (self::SYNONYMS[$t] ?? [] as $syn) {
                $out[] = $syn;
            }
        }

        return array_values(array_unique($out));
    }

    /** @return string[] */
    public static function tokens(string $s): array
    {
        $stop = array_map([self::class, 'normalize'], self::STOP);
        $out = [];
        foreach (preg_split('/\s+/u', self::normalize($s), -1, PREG_SPLIT_NO_EMPTY) as $w) {
            $w = preg_replace('/^(وال|بال|كال|فال|لل|ال)(?=.{3,})/u', '', $w);
            $w = preg_replace('/^[وبلكف](?=.{4,})/u', '', $w); // سابقة حرف واحد (بجفاء → جفاء)
            if (mb_strlen($w) >= 2 && ! in_array($w, $stop, true)) {
                $out[] = $w;
            }
        }

        return $out;
    }
}
