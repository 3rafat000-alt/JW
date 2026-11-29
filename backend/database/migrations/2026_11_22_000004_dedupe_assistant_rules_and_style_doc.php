<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * تنظيف: قواعد قديمة مكرّرة أو تناقض أسلوب «صوت جواهر» (مثل «لا تعيدي الدعوة أكثر من مرة»)،
 * ووثيقة «أسلوب الكلام» القديمة التي حلّت محلها وثيقة اللهجة. لا يُمسّ غير النصوص المطابقة حرفياً.
 */
return new class extends Migration
{
    private const SUPERSEDED = [
        'اسألي سؤالاً واحداً فقط في كل رد.',
        'استعملي لغة عربية بسيطة ودافئة تناسب سيدة في الأربعينات أو الخمسينات أو الستينات.',
        'ابدئي بتطمين السائلة وأنكِ تسمعينها قبل أي معلومة.',
        'لا تذكري أي سعر إلا إن كان مكتوباً في المعرفة، وإلا حوّليها إلى الشيخة.',
        'إن ترددت السائلة فاحترمي ذلك ولا تعيدي الدعوة أكثر من مرة.',
        'عند طلب موعد أو سعر أو رغبة بالاستمرار اعرضي التحويل إلى الشيخة على واتساب.',
    ];

    public function up(): void
    {
        $row = DB::table('assistant_settings')->first();
        if ($row && $row->rules) {
            $rules = json_decode($row->rules, true) ?: [];
            $clean = array_values(array_unique(array_filter($rules, fn ($r) => ! in_array($r, self::SUPERSEDED, true))));
            if ($clean !== $rules) {
                DB::table('assistant_settings')->where('id', $row->id)->update(['rules' => json_encode($clean, JSON_UNESCAPED_UNICODE)]);
            }
        }

        $hasNew = DB::table('knowledge_documents')->where('title', 'أسلوب الكلام (لهجة جواهر)')->where('is_active', true)->exists();
        if ($hasNew) {
            DB::table('knowledge_documents')->where('title', 'أسلوب الكلام')->update(['is_active' => false]);
        }
    }

    public function down(): void {}
};
