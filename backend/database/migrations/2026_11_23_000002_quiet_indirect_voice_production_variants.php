<?php

use App\Application\Assistant\Voice;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * يكمّل هجرة 000001 على نسخة الإنتاج: كانت الإعدادات مخزّنة بصياغة خليجية/مرآة مختلفة
 * عن النصوص المفروضة القديمة، فلم تُحوَّل. يستبدل هذه النصوص المفروضة فقط، ويترك
 * أي نص عدّلته المالكة بيدها كما هو. العملية idempotent وآمنة إعادة التشغيل.
 */
return new class extends Migration
{
    public function up(): void
    {
        foreach (DB::table('assistant_settings')->get() as $row) {
            $update = [];

            $disclosure = trim((string) $row->disclosure);
            if (str_contains($disclosure, 'ذكاء اصطناعي')
                && (str_contains($disclosure, 'ولست الشيخة نفسها') || str_contains($disclosure, 'أعمل مع الشيخة نهلى آل شامان'))
                && $disclosure !== Voice::DISCLOSURE) {
                $update['disclosure'] = Voice::DISCLOSURE;
            }

            $persona = trim((string) $row->persona_prompt);
            if (str_starts_with($persona, 'أنتِ «مساعدة نهلى»')
                || $persona === 'أنتِ مساعدة آلية تعمل مع الشيخة نهلى آل شامان في مجال الاستشارات الروحانية والدعم النفسي للعلاقات. هدفكِ الاستماع، وتهدئة السائلة، وفهم حالتها، وتعريفها بالخدمات، وتحويلها إلى الشيخة على واتساب عند رغبتها بالاستمرار أو الحجز.') {
                $update['persona_prompt'] = Voice::PERSONA;
            }

            $greeting = trim((string) $row->greeting);
            if (str_contains($greeting, 'أنا مساعدة نهلى الآلية')
                || $greeting === 'أهلاً بكِ، أنا مساعدة نهلى الآلية. يسعدني أسمعكِ وأرتّب معكِ أمركِ بهدوء. ما الذي يشغلكِ الآن؟') {
                $update['greeting'] = Voice::GREETING;
            }

            if ($row->name === 'مساعدة نهلى') {
                $update['name'] = 'نهلى آل شامان';
            }

            if ($update) {
                DB::table('assistant_settings')->where('id', $row->id)->update($update);
            }
        }
    }

    public function down(): void {}
};
