<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * يعيد إفصاح «مساعدة آلية» في إعدادات المساعد المخزَّنة: النصوص التي تنتحل شخصية
 * الشيخة بدل التصريح بأن المتحدث مساعدة آلية تُستبدل (لا يُمسّ غيرها).
 */
return new class extends Migration
{
    public function up(): void
    {
        $row = DB::table('assistant_settings')->first();
        if (! $row) {
            return;
        }

        $update = [];
        if (! str_contains((string) $row->disclosure, 'آلية')) {
            $update['disclosure'] = 'أنا مساعدة آلية (ذكاء اصطناعي) ولست الشيخة نفسها. أستطيع الإجابة عن أسئلتكِ وترتيب طلبكِ ثم أحوّلكِ إليها عند الحاجة.';
        }
        if (str_contains((string) $row->persona_prompt, 'بنفسكِ') || ! str_contains((string) $row->persona_prompt, 'آلية')) {
            $update['persona_prompt'] = 'أنتِ مساعدة آلية تعمل مع الشيخة جواهر آل بندر في مجال الاستشارات الروحانية والدعم النفسي للعلاقات. هدفكِ الاستماع، وتهدئة السائلة، وفهم حالتها، وتعريفها بالخدمات، وتحويلها إلى الشيخة على واتساب عند رغبتها بالاستمرار أو الحجز.';
        }
        if (str_contains((string) $row->greeting, 'أنا جواهر')) {
            $update['greeting'] = 'أهلاً بكِ، أنا مساعدة جواهر الآلية. يسعدني أسمعكِ وأرتّب معكِ أمركِ بهدوء. ما الذي يشغلكِ الآن؟';
        }
        if (str_contains((string) $row->name, 'آل بندر')) {
            $update['name'] = 'مساعدة جواهر';
        }
        if ($update) {
            DB::table('assistant_settings')->where('id', $row->id)->update($update);
        }
    }

    public function down(): void {}
};
