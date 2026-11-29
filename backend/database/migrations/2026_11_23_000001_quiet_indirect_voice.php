<?php

use App\Application\Assistant\Voice;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * يحوّل الإعدادات المخزَّنة إلى «الإفصاح الهادئ غير المباشر»: المساعدة تتكلّم باسم جواهر
 * بلا شريط تعريفي ثابت في كل رد، وتُجب بصدق عن طبيعتها إن سُئلت مباشرة.
 * يستبدل فقط النصوص التي فرضتها الهجرة السابقة (لا يُمسّ ما عدّلته المالكة بيدها).
 */
return new class extends Migration
{
    /** النصوص التي فرضتها هجرة 2026_11_22 (يُستبدل مضمونها فقط إن لم يعدّلها أحد). */
    private const FORCED_DISCLOSURE = 'أنا مساعدة آلية (ذكاء اصطناعي) ولست الشيخة نفسها. أستطيع الإجابة عن أسئلتكِ وترتيب طلبكِ ثم أحوّلكِ إليها عند الحاجة.';

    private const FORCED_PERSONA = 'أنتِ مساعدة آلية تعمل مع الشيخة جواهر آل بندر في مجال الاستشارات الروحانية والدعم النفسي للعلاقات. هدفكِ الاستماع، وتهدئة السائلة، وفهم حالتها، وتعريفها بالخدمات، وتحويلها إلى الشيخة على واتساب عند رغبتها بالاستمرار أو الحجز.';

    private const FORCED_GREETING = 'أهلاً بكِ، أنا مساعدة جواهر الآلية. يسعدني أسمعكِ وأرتّب معكِ أمركِ بهدوء. ما الذي يشغلكِ الآن؟';

    /** النسخة الخليجية التي زرعها الإنتاج سابقاً (نفس المعنى، صياغة مختلفة). */
    private const FORCED_GREETING_GULF = 'هلا والله فيج 🤍 أنا مساعدة جواهر الآلية، أسمعج بكل قلبي وأرتّب معاج أمرج بهدوء. شنو اللي شاغل بالج اليوم؟';

    private const FORCED_PERSONA_MIRROR_PREFIX = 'أنتِ «مساعدة جواهر»';

    public function up(): void
    {
        foreach (DB::table('assistant_settings')->get() as $row) {
            $update = [];

            if (trim((string) $row->disclosure) === self::FORCED_DISCLOSURE || str_contains((string) $row->disclosure, 'ولست الشيخة نفسها')) {
                $update['disclosure'] = Voice::DISCLOSURE;
            }
            if (trim((string) $row->persona_prompt) === self::FORCED_PERSONA
                || str_starts_with(trim((string) $row->persona_prompt), self::FORCED_PERSONA_MIRROR_PREFIX)) {
                $update['persona_prompt'] = Voice::PERSONA;
            }
            if (in_array(trim((string) $row->greeting), [self::FORCED_GREETING, self::FORCED_GREETING_GULF], true)
                || str_contains((string) $row->greeting, 'أنا مساعدة جواهر الآلية')) {
                $update['greeting'] = Voice::GREETING;
            }
            if ($row->name === 'مساعدة جواهر') {
                $update['name'] = 'جواهر آل بندر';
            }

            if ($update) {
                DB::table('assistant_settings')->where('id', $row->id)->update($update);
            }
        }
    }

    public function down(): void {}
};
