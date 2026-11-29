<?php

namespace Database\Seeders;

use App\Application\Assistant\Voice;
use App\Application\Knowledge\KnowledgeIndexer;
use App\Domain\Assistant\Models\AssistantSetting;
use App\Domain\Knowledge\Models\KnowledgeDocument;
use Illuminate\Database\Seeder;

/**
 * يضبط «صوت جواهر» (لهجة خليجية دافئة وإفصاح هادئ غير مباشر) دون المساس ببقية المعرفة التي عدّلتها المالكة.
 * آمن لإعادة التشغيل: يحدّث وثيقتين بعنوانهما فقط ويدمج القواعد دون تكرار.
 */
class AssistantVoiceSeeder extends Seeder
{
    public function run(KnowledgeIndexer $indexer): void
    {
        $s = AssistantSetting::current();
        $s->update([
            'name' => 'جواهر آل بندر',
            'tone' => Voice::TONE,
            'persona_prompt' => Voice::PERSONA,
            'greeting' => Voice::GREETING,
            'disclosure' => Voice::DISCLOSURE,
            'whatsapp_prefill' => Voice::WHATSAPP_PREFILL,
            'rules' => array_values(array_unique(array_merge(Voice::RULES, $s->rules ?? []))),
        ]);

        foreach ([
            ['style', Voice::STYLE_DOC_TITLE, Voice::STYLE_DOC],
            ['script', Voice::WHATSAPP_DOC_TITLE, Voice::WHATSAPP_DOC],
        ] as [$category, $title, $content]) {
            $doc = KnowledgeDocument::updateOrCreate(
                ['title' => $title],
                ['category' => $category, 'content' => $content, 'is_active' => true],
            );
            $indexer->index($doc);
        }
    }
}
