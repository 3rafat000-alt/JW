<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /** النصوص التعبيرية (إيموجي) التي يجب ألا تظهر في نصوص المساعد والمعرفة. */
    private const EMOJI = '/[\x{1F000}-\x{1FAFF}\x{2600}-\x{27BF}\x{2B00}-\x{2BFF}\x{FE0F}\x{200D}]/u';

    private const NO_EMOJI_RULE = 'لا تستخدمي الإيموجي أو الرموز التعبيرية في ردودكِ إطلاقاً؛ اكتفي بالنص وعلامات الترقيم.';

    public function up(): void
    {
        $this->cleanAssistantSettings();
        $this->cleanKnowledge();
    }

    public function down(): void
    {
        // لا يمكن استرجاع الإيموجي المحذوف، والحذف مقصود.
    }

    private function cleanAssistantSettings(): void
    {
        $row = DB::table('assistant_settings')->orderBy('id')->first();
        if (! $row) {
            return;
        }

        $update = [];
        foreach (['name', 'persona_prompt', 'tone', 'greeting', 'disclosure', 'forbidden_topics', 'whatsapp_prefill'] as $col) {
            if (! is_string($row->{$col}) || $row->{$col} === '') {
                continue;
            }
            $clean = $this->clean($row->{$col});
            if ($clean !== $row->{$col}) {
                $update[$col] = $clean;
            }
        }

        $rules = json_decode((string) ($row->rules ?? '[]'), true);
        $rules = is_array($rules) ? array_values(array_filter(array_map(fn ($r) => is_string($r) ? $this->clean($r) : $r, $rules), fn ($r) => is_string($r) && trim($r) !== '')) : [];
        if (! in_array(self::NO_EMOJI_RULE, $rules, true)) {
            $rules[] = self::NO_EMOJI_RULE;
        }
        if ($rules !== json_decode((string) ($row->rules ?? '[]'), true)) {
            $update['rules'] = json_encode($rules, JSON_UNESCAPED_UNICODE);
        }

        if ($update !== []) {
            $update['updated_at'] = now();
            DB::table('assistant_settings')->where('id', $row->id)->update($update);
        }
    }

    private function cleanKnowledge(): void
    {
        foreach (DB::table('knowledge_documents')->get(['id', 'title', 'category', 'content']) as $doc) {
            $update = [];
            foreach (['title', 'category', 'content'] as $col) {
                $clean = $this->clean((string) $doc->{$col});
                if ($clean !== (string) $doc->{$col}) {
                    $update[$col] = $clean;
                }
            }
            if ($update !== []) {
                $update['updated_at'] = now();
                DB::table('knowledge_documents')->where('id', $doc->id)->update($update);
            }
        }

        foreach (DB::table('knowledge_chunks')->get(['id', 'content', 'normalized']) as $chunk) {
            $update = [];
            foreach (['content', 'normalized'] as $col) {
                $clean = $this->clean((string) $chunk->{$col});
                if ($clean !== (string) $chunk->{$col}) {
                    $update[$col] = $clean;
                }
            }
            if ($update !== []) {
                $update['updated_at'] = now();
                DB::table('knowledge_chunks')->where('id', $chunk->id)->update($update);
            }
        }
    }

    private function clean(string $text): string
    {
        $clean = preg_replace(self::EMOJI, '', $text) ?? $text;
        $clean = preg_replace('/[ \t]{2,}/u', ' ', $clean) ?? $clean;
        $clean = preg_replace('/\s+([،,.!؟؛:])/u', '$1', $clean) ?? $clean;

        return trim($clean);
    }
};
