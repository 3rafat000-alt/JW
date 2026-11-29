<?php

namespace App\Application\Knowledge;

use App\Domain\Knowledge\Models\KnowledgeDocument;
use App\Infrastructure\Retrieval\ArabicText;

class KnowledgeIndexer
{
    /** يقطّع المستند إلى مقاطع على حدود الفقرات والجمل ويخزّن نسخة مطبّعة للبحث. */
    public function index(KnowledgeDocument $doc): void
    {
        $doc->chunks()->delete();
        $limit = config('jw.rag.chunk_chars');
        $buffer = '';
        $chunks = [];
        $units = preg_split('/(\R{2,}|(?<=[\.\!\?؟۔])\s+)/u', $doc->title."\n".$doc->content, -1, PREG_SPLIT_NO_EMPTY);
        foreach ($units as $u) {
            $u = trim($u);
            if ($u === '') {
                continue;
            }
            if (mb_strlen($buffer) + mb_strlen($u) > $limit && $buffer !== '') {
                $chunks[] = $buffer;
                $buffer = '';
            }
            $buffer .= ($buffer ? ' ' : '').$u;
        }
        if ($buffer !== '') {
            $chunks[] = $buffer;
        }
        foreach ($chunks as $i => $text) {
            $norm = ArabicText::normalize($text);
            $doc->chunks()->create([
                'position' => $i,
                'content' => $text,
                'normalized' => $norm,
                'token_count' => count(ArabicText::tokens($norm)),
            ]);
        }
    }
}
