<?php

namespace App\Support;

/** أسماء الدول بالعربية لأشهر البلدان وعلم الدولة (إيموجي) لنص الإشعار. اللوحة تستعمل Intl في المتصفح للبقية. */
final class Countries
{
    private const AR = [
        'SA' => 'السعودية', 'AE' => 'الإمارات', 'KW' => 'الكويت', 'QA' => 'قطر', 'BH' => 'البحرين', 'OM' => 'عُمان',
        'IQ' => 'العراق', 'SY' => 'سوريا', 'JO' => 'الأردن', 'LB' => 'لبنان', 'PS' => 'فلسطين', 'YE' => 'اليمن',
        'EG' => 'مصر', 'LY' => 'ليبيا', 'TN' => 'تونس', 'DZ' => 'الجزائر', 'MA' => 'المغرب', 'SD' => 'السودان',
        'MR' => 'موريتانيا', 'SO' => 'الصومال', 'TR' => 'تركيا', 'IR' => 'إيران', 'DE' => 'ألمانيا', 'FR' => 'فرنسا',
        'GB' => 'بريطانيا', 'NL' => 'هولندا', 'SE' => 'السويد', 'BE' => 'بلجيكا', 'ES' => 'إسبانيا', 'IT' => 'إيطاليا',
        'US' => 'الولايات المتحدة', 'CA' => 'كندا', 'AU' => 'أستراليا', 'MY' => 'ماليزيا', 'ID' => 'إندونيسيا',
    ];

    public static function name(?string $cc): string
    {
        $cc = strtoupper((string) $cc);

        return self::AR[$cc] ?? ($cc !== '' ? $cc : 'بلد غير معروف');
    }

    public static function flag(?string $cc): string
    {
        $cc = strtoupper((string) $cc);
        if (! preg_match('/^[A-Z]{2}$/', $cc)) {
            return '🌐';
        }

        return mb_chr(0x1F1E6 + ord($cc[0]) - 65).mb_chr(0x1F1E6 + ord($cc[1]) - 65);
    }
}
