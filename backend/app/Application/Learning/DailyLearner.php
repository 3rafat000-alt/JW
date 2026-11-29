<?php

namespace App\Application\Learning;

use App\Application\Assistant\PromptBuilder;
use App\Domain\Assistant\Models\AssistantSetting;
use App\Domain\Conversation\Models\Conversation;
use App\Domain\Learning\Models\LearningLog;
use App\Infrastructure\Llm\OpenRouterClient;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * التدريب اليومي: يحلّل محادثات الأمس (ما نجح في الوصول إلى الحجز والدفع وما تعثّر)
 * ويستخرج قواعد أسلوب جديدة تُطبَّق تلقائياً في الردود التالية، مع سجل تراجعه المالكة.
 */
class DailyLearner
{
    public function __construct(private OpenRouterClient $llm) {}

    /** يحلّل محادثات يوم معيّن (افتباراً الأمس) ويحفظ النتيجة. */
    public function run(?string $day = null): LearningLog
    {
        $date = $day ?: now()->subDay()->toDateString();

        $existing = LearningLog::whereDate('run_date', $date)->first();
        if ($existing && in_array($existing->status, ['applied', 'pending', 'rejected'], true)) {
            return $existing;
        }

        $log = $existing ?? LearningLog::create(['run_date' => $date]);

        try {
            [$convs, $msgs] = $this->gather($date);
            $log->update(['conversations_analyzed' => $convs, 'messages_analyzed' => $msgs]);

            if ($msgs < 6) {
                return $log->update(['status' => 'skipped', 'summary' => 'لا توجد محادثات كافية في هذا اليوم للتحليل.']) ? $log : $log;
            }

            $analysis = $this->analyze($date);
            if ($analysis === null) {
                return $log->update(['status' => 'skipped', 'summary' => 'تعذّر التحليل اليوم.']) ? $log : $log;
            }

            // القواعد المقترحة لا تُطبَّق قبل موافقة المالكة من اللوحة.
            $rules = $this->cleanRules($analysis['rules'] ?? []);
            if (! empty($analysis['whatsapp'])) {
                foreach ($this->cleanStyles($analysis['style'] ?? []) as $phrase) {
                    $rules[] = PromptBuilder::WA_RULE_PREFIX.$phrase;
                }
                $rules = array_values(array_unique($rules));
            }

            $log->update([
                'summary' => mb_substr((string) ($analysis['summary'] ?? ''), 0, 4000),
                'applied_rules' => $rules,
                'suggested_knowledge' => array_values(array_slice($analysis['knowledge'] ?? [], 0, 10)),
                'status' => $rules === [] ? 'skipped' : 'pending',
            ]);

            return $log;
        } catch (Throwable $e) {
            Log::warning('daily_learning_failed', ['error' => $e->getMessage()]);
            $log->update(['status' => 'failed', 'error' => mb_substr($e->getMessage(), 0, 490)]);

            return $log;
        }
    }

    /** @return array{0:int,1:int} عدد المحادثات والرسائل في اليوم */
    private function gather(string $date): array
    {
        $convs = Conversation::whereDate('last_message_at', $date)->count();
        $msgs = Conversation::whereDate('last_message_at', $date)
            ->with('messages')
            ->get()
            ->sum(fn ($c) => $c->messages()->count());

        return [$convs, $msgs];
    }

    /** @return array{summary:string,rules:array<int,string>,style:array<int,string>,knowledge:array<int,array{title:string,content:string}>,whatsapp:bool}|null */
    private function analyze(string $date): ?array
    {
        $transcripts = Conversation::whereBetween('last_message_at', [$date.' 00:00:00', $date.' 23:59:59'])
            ->with(['messages' => fn ($q) => $q->orderBy('id')])
            ->latest('id')
            ->limit(25)
            ->get()
            ->map(function ($c) {
                $lines = $c->messages->map(fn ($m) => DeepLearner::line($m->role, $m->content, 300))->implode("\n");

                return "محادثة (القناة: {$c->channel}، المرحلة: {$c->lead_stage}):\n".$lines;
            })
            ->implode("\n\n====\n\n");

        if ($transcripts === '') {
            return null;
        }

        $hasWhatsapp = str_contains($transcripts, 'whatsapp');
        $transcripts = mb_substr($transcripts, 0, 14000);
        $prompt = <<<TXT
أنتِ مدرّبة احترافية لمبيعات استشارات روحانية. هذه محادثات فعلية بين الزبونات والمساعدة التي تتكلم باسم الشيخة جواهر.

المهمة: اقرئي المحادثات وحدّدي:
1. ما الذي نجح فعلاً في تقدّم الزبونة نحو الحجز والدفع (ردود عملت، توقيت مناسب، معالجة اعتراض نجحت).
2. ما الذي عطّل التقدّم (ردود عامة، فهم خاطئ لحاجتها، اعتراضات لم تُعالج، دعوة مبكرة جداً أو متأخرة).
3. قواعد أسلوب عملية قابلة للتطبيق غداً لتحسين التحويل إلى الحجز والدفع، بصيغة مؤنثة، دون ضغط أو تخويف أو وعود نتائج.
4. عبارات من «جواهر (كلامها الحقيقي)» نفسها تستحق أن تتبنّاها المساعدة كما هي أو بتلييف يسير: طريقة افتتاحها لكلامها، دفؤها، أسئلتها، تشجيعها — أسلوبها هي المرجع، لا أسلوب الآلة.

قواعد صارمة: لا تخترع أسعاراً أو نتائج أو معلومات غير موجودة في النص. لا تقترح قواعد تخالف الأمان (لا استعجال مصطنع، لا تخويف، لا وعود نتائج).

أعيدي JSON حصراً بهذا الشكل:
{"summary":"ملخص من 3-5 جمل بالعربية عمّا نجح وتعثّر","rules":["قاعدة أسلوب 1","قاعدة أسلوب 2"],"style":["عبارة حقيقية من كلام الشيخة تستحق التبنّي"],"knowledge":[{"title":"عنوان معرفة مقترحة","content":"محتوى مقترح إن ظهر نقص واضح"}]}

المحادثات:
{$transcripts}
TXT;

        $raw = $this->llm->chat(
            [['role' => 'user', 'content' => $prompt]],
            null, 0.4, 1800
        );

        $result = $this->parseJson($raw);
        if ($result === null) {
            return null;
        }
        $result['whatsapp'] = $hasWhatsapp;

        return $result;
    }

    /** موافقة المالكة: تُدمج القواعد المقترحة في أسلوب المساعدة وتصبح مطبَّقة. */
    public function approve(LearningLog $log): LearningLog
    {
        if ($log->status === 'pending') {
            $this->mergeRules($log->applied_rules ?? []);
            $log->update(['status' => 'applied']);
        }

        return $log;
    }

    public function reject(LearningLog $log): LearningLog
    {
        if ($log->status === 'pending') {
            $log->update(['status' => 'rejected']);
        }

        return $log;
    }

    /** @return array<int, string> */
    private function cleanRules(array $new): array
    {
        return collect($new)
            ->filter(fn ($r) => is_string($r) && mb_strlen(trim($r)) > 15 && mb_strlen($r) < 400)
            ->map(fn ($r) => trim($r))
            ->unique()->values()->take(8)->all();
    }

    /** @return array<int, string> */
    private function cleanStyles(array $new): array
    {
        return collect($new)
            ->filter(fn ($s) => is_string($s) && mb_strlen(trim($s)) > 8 && mb_strlen($s) < 300)
            ->map(fn ($s) => trim($s))
            ->unique()->values()->take(4)->all();
    }

    /** يدمج القواعد الجديدة مع القواعد المطبّقة سابقاً بحد أقصى يمنع تضخّم النظام. */
    private function mergeRules(array $new): array
    {
        $new = collect($new)
            ->filter(fn ($r) => is_string($r) && mb_strlen(trim($r)) > 15 && mb_strlen($r) < 400)
            ->map(fn ($r) => trim($r))
            ->values()
            ->all();

        if ($new === []) {
            return AssistantSetting::current()->rules ?? [];
        }

        $current = collect(AssistantSetting::current()->rules ?? []);
        // نحتفظ بآخر 20 قاعدة تدريب حتى لا يتضخم موجّه النظام.
        $merged = $current->merge($new)->unique()->values();
        if ($merged->count() > 20) {
            $merged = $merged->slice($merged->count() - 20)->values();
        }
        $merged = $merged->all();
        AssistantSetting::current()->update(['rules' => $merged]);

        return $merged;
    }

    /** @return array{summary:string,rules:array<int,string>,style:array<int,string>,knowledge:array<int,array{title:string,content:string}>,whatsapp:bool}|null */
    private function parseJson(string $raw): ?array
    {
        $start = mb_strpos($raw, '{');
        $end = mb_strrpos($raw, '}');
        if ($start === false || $end === false || $end <= $start) {
            return null;
        }
        $data = json_decode(mb_substr($raw, $start, $end - $start + 1), true);
        if (! is_array($data)) {
            return null;
        }

        return [
            'summary' => (string) ($data['summary'] ?? ''),
            'rules' => array_values(array_filter((array) ($data['rules'] ?? []), 'is_string')),
            'style' => array_values(array_filter((array) ($data['style'] ?? []), 'is_string')),
            'knowledge' => array_values(array_filter((array) ($data['knowledge'] ?? []), fn ($k) => is_array($k) && isset($k['title'], $k['content']))),
        ];
    }
}
