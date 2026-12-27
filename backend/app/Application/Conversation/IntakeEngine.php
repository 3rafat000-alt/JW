<?php

namespace App\Application\Conversation;

use App\Domain\Conversation\Models\Conversation;

/**
 * محرّك استقبال العميلات: يستخرج المعلومات التي ذكرتها الزبونة صراحةً من رسائلها،
 * يخزّنها في conversations.intake (JSON)، يحسب مرحلة المحادثة (agent_stage)، ويبني ملخصاً قصيراً
 * يُحقن في موجّه المساعدة حتى لا تعيد السؤال عمّا أُجيب عنه.
 * لا يختلق معلومة ولا يخمّن ما لم تقله الزبونة صراحةً.
 */
class IntakeEngine
{
    public const LABELS = [
        'new_visitor' => 'زائرة جديدة',
        'greeting' => 'ترحيب',
        'intent_discovery' => 'اكتشاف الموضوع',
        'client_details' => 'بيانات العميلة',
        'case_details' => 'تفاصيل الحالة',
        'service_information' => 'معلومات الخدمة',
        'ready_for_contact' => 'جاهزة للتواصل',
        'whatsapp_handoff' => 'تسليم لواتساب',
        'completed' => 'مكتملة',
        'human_review' => 'مراجعة بشرية',
        'active' => 'نشطة',
        'understanding_case' => 'فهم الحالة',
        'collecting_details' => 'جمع التفاصيل',
        'answering_questions' => 'إجابة الاستفسارات',
        'ready_for_sheikha' => 'جاهزة للشيخة',
        'waiting_for_sheikha' => 'بانتظار الشيخة',
        'human_takeover' => 'تولّت الشيخة المحادثة',
        'closed' => 'مغلقة',
    ];

    /** الكلمات التي تُشير إلى أن التالي اسم (لتفادي التقاط «من» و«في» و«عندي» كاسم). */
    private const NOT_NAMES = ['من', 'في', 'عندي', 'عند', 'متزوجة', 'مطلقة', 'حابة', 'ابي', 'أبي', 'ابغى', 'أبغى', 'بدي', 'اريد', 'أريد', 'بخير', 'تعبانة', 'زعلانة', 'هنا', 'جاية', 'جيت', 'مو', 'ما', 'مش', 'اللي', 'منها', 'محتاجة', 'سنة', 'سنه'];

    private const COUNTRIES = [
        'الكويت' => 'الكويت', 'كويت' => 'الكويت', 'بالكويت' => 'الكويت',
        'قطر' => 'قطر', 'بقطر' => 'قطر',
        'الإمارات' => 'الإمارات', 'الامارات' => 'الإمارات', 'امارات' => 'الإمارات', 'دبي' => 'الإمارات', 'أبوظبي' => 'الإمارات', 'ابوظبي' => 'الإمارات', 'الشارقة' => 'الإمارات',
        'السعودية' => 'السعودية', 'السعوديه' => 'السعودية', 'الرياض' => 'السعودية', 'جدة' => 'السعودية', 'الدمام' => 'السعودية',
        'البحرين' => 'البحرين', 'عمان' => 'عمان', 'العراق' => 'العراق', 'سوريا' => 'سوريا', 'الأردن' => 'الأردن', 'الاردن' => 'الأردن',
        'لبنان' => 'لبنان', 'فلسطين' => 'فلسطين', 'مصر' => 'مصر', 'المغرب' => 'المغرب', 'اليمن' => 'اليمن', 'تركيا' => 'تركيا',
    ];

    private const TOPICS = [
        'جلب الحبيب' => ['جلب الحبيب', 'أرجع حبيبي', 'ارجع حبيبي', 'يرجع حبيبي', 'ترجع حبيبي', 'بدي حبيبي', 'حبيب'],
        'العلاقات الزوجية' => ['زوجي', 'زوج', 'زوجة', 'شريك حياتي'],
        'سحر التفريق' => ['سحر التفريق', 'تفريق', 'يفرق'],
        'السحر' => ['سحر', 'مسحورة', 'مسحور', 'طلسم', 'معمول'],
        'الفراق والطلاق' => ['طلاق', 'فراق', 'مطلقة', 'انفصال'],
        'تيسير الزواج' => ['زواج', 'خطبة', 'خطيبي', 'نصيب'],
        'العين والحسد' => ['عين', 'حسد', 'محسودة'],
        'الكوابيس والقلق' => ['كوابيس', 'أرق', 'ارق', 'قلق', 'تعب', 'خوف'],
        'البرود والإهمال' => ['برود', 'إهمال', 'اهمال', 'ما يهتم', 'ما يسأل'],
        'الخلافات والصلح' => ['خلاف', 'خصام', 'مشاكل', 'صلح', 'زعل'],
        'الرقية الشرعية' => ['رقية', 'تحصين', 'أذكار', 'اذكار'],
    ];

    /** استخراج المعلومات وحفظها. @return array<string, mixed> */
    public function process(Conversation $c, string $text): array
    {
        $intake = $c->intake ?? [];
        $text = trim($text);
        if ($text === '') {
            return $intake;
        }

        // الاسم
        if (preg_match('/(?:اسمي|اسمى|اسمي هو|انا اسمي|أنا اسمي)\s+([\p{Arabic}]{2,25})/u', $text, $m)) {
            $name = $this->cleanPhrase($m[1]);
            if ($name !== '' && ! in_array($name, self::NOT_NAMES, true)) {
                $intake['name'] = $name;
            }
        }

        // العمر
        if (preg_match('/(?:عمري|سنّي|سني|عندي)\s*(\d{1,2})\s*(?:سنة|سنه|عام)?/u', $text, $m) && (int) $m[1] > 0) {
            $intake['age'] = (int) $m[1];
        } elseif (preg_match('/(?<![\d])(\d{1,2})\s*(?:سنة|سنه)\b/u', $text, $m) && (int) $m[1] > 0 && (int) $m[1] < 100) {
            $intake['age'] ??= (int) $m[1];
        }

        // الدولة
        foreach (self::COUNTRIES as $word => $country) {
            if (mb_stripos($text, $word) !== false) {
                $intake['country'] = $country;
                break;
            }
        }

        // الشخص المعني
        if (preg_match('/(?:زوجي|الزوج|زوج)/u', $text)) {
            $intake['relation'] = 'الزوج';
        } elseif (preg_match('/(?:حبيبي|الحبيب|حبيب)/u', $text)) {
            $intake['relation'] = 'الحبيب';
        } elseif (preg_match('/(?:خطيبي|خطيبة|الخطيب)/u', $text)) {
            $intake['relation'] = 'الخطيب';
        } elseif (preg_match('/(?:طليقي|السابق)/u', $text)) {
            $intake['relation'] = 'الطليق';
        }

        if (preg_match('/(?:اسمه|اسم زوجي|اسم حبيبي|اسم خطيبي)\s+([\p{Arabic}]{2,25})/u', $text, $m)) {
            $pn = $this->cleanPhrase($m[1]);
            $name = $pn !== '' ? $pn : null;
            if ($name && ! in_array($name, self::NOT_NAMES, true)) {
                $intake['person_name'] = $name;
            }
        }
        if (preg_match('/(?:عمره|عمر زوجي|عمره تقريبا)\s*(\d{1,2})/u', $text, $m) && (int) $m[1] > 0) {
            $intake['person_age'] = (int) $m[1];
        }

        // اللهجة
        $dialect = null;
        if (preg_match('/شحالج|حياج الله|وايد|عقب/u', $text)) {
            $dialect = 'إماراتية';
        } elseif (preg_match('/شلونج|شنو|ماكو|جذي|عساج/u', $text)) {
            $dialect = 'كويتية';
        } elseif (preg_match('/شخبارج|شو|ابداج|تبين/u', $text)) {
            $dialect = 'قطرية';
        }
        if ($dialect) {
            $intake['dialect'] = $dialect;
        }

        // الموضوع
        $topics = $intake['topics'] ?? [];
        foreach ($this->detectTopics($text) as $topic) {
            if (! in_array($topic, $topics, true)) {
                $topics[] = $topic;
            }
            if (empty($intake['topic']) || $intake['topic'] === 'العلاقات الزوجية') {
                $intake['topic'] = $topic;
            }
        }
        if ($topics) {
            $intake['topics'] = array_values($topics);
        }

        // متى بدأت المشكلة
        if (preg_match('/(?:من|منذ|صار لي|صلي|لي)\s+((?:\d+\s*)?(?:سنة|سنه|سنوات|سنتين|سنين|شهر|شهران|شهرين|شهور|أشهر|اشهر|أسبوع|اسبوع|أسبوعين|اسبوعين|ايام|أيام)(?:\s*(?:ونص|كامل|كاملة|تقريبا|تقريباً))?)/u', $text, $m)) {
            $when = $this->cleanPhrase($m[1]);
            if ($when !== '' && mb_strlen($when) <= 50) {
                $intake['started_at'] = $when;
            }
        }

        // الهدف / الطلب
        if (preg_match('/(?:أبي|ابي|أبغى|ابغى|بدي|أريد|اريد|حابة|أتمنى|اتمنى)\s+([^\.\!\؟\n]{3,80})/u', $text, $m)) {
            $goal = $this->cleanPhrase($m[1]);
            if ($goal !== '') {
                $intake['goal'] = $goal;
            }
        }

        $intake['updated_at'] = now()->toIso8601String();
        $intake['completeness'] = $this->completeness($intake);

        $c->forceFill([
            'intake' => $intake,
            'memory_summary' => $this->summary($intake),
        ])->saveQuietly();

        return $intake;
    }

    /** اكتشاف مواضيع الرسالة من الكلمات المفتاحية (نفس خريطة الاستقبال). @return array<int,string> */
    public function detectTopics(string $text): array
    {
        $out = [];
        foreach (self::TOPICS as $topic => $words) {
            foreach ($words as $w) {
                if (mb_stripos($text, $w) !== false) {
                    $out[] = $topic;
                    break;
                }
            }
        }

        return $out;
    }

    /** ملخص عربي قصير للملف المحفوظ. */
    public function summary(array $intake): string
    {
        $bits = [];
        $map = ['name' => 'الاسم', 'age' => 'العمر', 'country' => 'الدولة', 'dialect' => 'اللهجة', 'relation' => 'الشخص المعني', 'person_name' => 'اسمه', 'topic' => 'الموضوع', 'started_at' => 'منذ', 'goal' => 'الهدف'];
        foreach ($map as $k => $label) {
            if (isset($intake[$k]) && $intake[$k] !== '') {
                $bits[] = $label.': '.$intake[$k];
            }
        }
        if (! empty($intake['topics'])) {
            $bits[] = 'الاهتمامات: '.implode('، ', $intake['topics']);
        }

        return implode(' · ', $bits);
    }

    /** نسبة اكتمال بيانات الاستقبال الأساسية (0-100). */
    public function completeness(array $intake): int
    {
        $keys = ['name', 'topic', 'started_at', 'goal', 'country', 'relation'];
        $filled = 0;
        foreach ($keys as $k) {
            if (isset($intake[$k]) && $intake[$k] !== '') {
                $filled++;
            }
        }

        return (int) round(($filled / count($keys)) * 100);
    }

    /** المرحلة التالية بحسب القناة، المعلومات المجموعة، وحالة المحادثة. */
    public function stageAfter(Conversation $c, array $intake, bool $suggest = false, bool $booking = false): string
    {
        if ($c->status === 'closed') {
            return 'completed';
        }
        if ($c->human_controlled) {
            return 'human_takeover';
        }
        $isWa = $c->channel === 'whatsapp';
        if ($booking) {
            return $isWa ? 'ready_for_sheikha' : 'ready_for_contact';
        }
        if ($suggest) {
            return $isWa ? 'ready_for_sheikha' : 'whatsapp_handoff';
        }
        if ($isWa) {
            if (empty($intake['topic'])) {
                return 'understanding_case';
            }
            if (empty($intake['name']) || empty($intake['started_at']) || empty($intake['goal'])) {
                return 'collecting_details';
            }

            return 'answering_questions';
        }

        if (empty($intake['topic'])) {
            return 'intent_discovery';
        }
        if (empty($intake['name'])) {
            return 'client_details';
        }
        if (empty($intake['started_at']) || empty($intake['goal'])) {
            return 'case_details';
        }

        return 'service_information';
    }

    public static function stageLabel(?string $stage): string
    {
        return $stage ? (self::LABELS[$stage] ?? $stage) : '—';
    }

    private function cleanPhrase(string $text): string
    {
        $text = preg_replace('/[\x{064B}-\x{065F}\x{0640}]/u', '', $text) ?? $text;
        $text = preg_replace('/\s+/u', ' ', trim($text)) ?? $text;
        // trim() مع علامات ترقيم عربية متعددة البايت قد يقتطع جزءاً من آخر حرف — نستخدم preg_replace آمن UTF-8.
        $text = preg_replace('/^[\s\p{P}]+|[\s\p{P}]+$/u', '', $text) ?? $text;

        return $text;
    }
}
