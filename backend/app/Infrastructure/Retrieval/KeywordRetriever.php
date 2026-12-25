<?php

namespace App\Infrastructure\Retrieval;

use App\Domain\Knowledge\Models\KnowledgeChunk;

/**
 * استرجاع BM25 مبسّط فوق مقاطع المعرفة. الواجهة معزولة هنا،
 * فيمكن استبدالها لاحقاً بمتجهات (embeddings) دون لمس بقية النظام.
 */
class KeywordRetriever
{
    /** @return array<int, array{id:int,title:string,category:string,content:string,score:float}> */
    public function search(string $query, int $topK = 4): array
    {
        $q = ArabicText::expand(ArabicText::tokens($query));
        if (! $q) {
            return [];
        }

        $chunks = KnowledgeChunk::query()
            ->whereHas('document', fn ($d) => $d->where('is_active', true))
            ->with('document:id,title,category')
            ->orderBy('id')
            ->get();
        $n = max(1, $chunks->count());
        $avg = max(1, $chunks->avg('token_count') ?: 1);

        $df = [];
        $tokenized = [];
        foreach ($chunks as $c) {
            $tokenized[$c->id] = array_count_values(ArabicText::tokens($c->normalized));
            foreach (array_keys($tokenized[$c->id]) as $term) {
                $df[$term] = ($df[$term] ?? 0) + 1;
            }
        }

        $scored = [];
        foreach ($chunks as $c) {
            $tf = $tokenized[$c->id];
            $len = max(1, $c->token_count);
            $score = 0.0;
            foreach (array_unique($q) as $term) {
                $f = $tf[$term] ?? 0;
                if (! $f) {
                    continue;
                }
                $idf = log(1 + ($n - ($df[$term] ?? 0) + 0.5) / (($df[$term] ?? 0) + 0.5));
                $score += $idf * ($f * 2.2) / ($f + 1.2 * (0.25 + 0.75 * $len / $avg));
            }
            if ($score > 0) {
                $scored[] = [
                    'id' => $c->knowledge_document_id,
                    'title' => $c->document->title,
                    'category' => $c->document->category,
                    'content' => $c->content,
                    'score' => round($score, 3),
                ];
            }
        }

        usort($scored, fn ($a, $b) => $b['score'] <=> $a['score']);

        return array_slice($scored, 0, $topK);
    }
}
