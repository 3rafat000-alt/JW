<?php

namespace App\Application\Learning;

use App\Application\Assistant\PromptBuilder;
use App\Domain\Assistant\Models\AssistantSetting;
use App\Domain\Conversation\Models\Conversation;
use App\Domain\Learning\Models\LearningLog;
use App\Infrastructure\Llm\LlmClient;
use App\Infrastructure\Llm\QuotaExceededException;
use App\Infrastructure\Llm\SpendCapException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * التدريب العميق: يقرأ كل المحادثات (الموقع وواتساب بما فيها القديمة المستوردة) على دفعات،
 * يستخرج من كل دفعة ما نجح وما تعثّر وقواعد الأسلوب، ثم يدمجها في اقتراح واحد ينتظر موافقة المالكة.
 * يُشغَّل في الخلفية (جدولة كل دقيقة)، ويكمل من حيث توقف إن بقي تاريخ أقدم.
 */
class DeepLearner
{
    public const BATCH_CHARS = 6000;

    public const MAX_BATCHES = 30;

    public const MIN_MESSAGES = 4;

    /** حصة تُترك دائماً لردود الزائرات حين يكون الحدّ المجاني صغيراً (50 يومياً). */
    public const CHAT_RESERVE = 25;

    public function __construct(private LlmClient $llm) {}

    /** يضع تدريباً عميقاً في الطابور (أو يعيد الجاري حالياً). */
    public function queue(): LearningLog
    {
        $log = LearningLog::where('kind', 'deep')->whereDate('run_date', now()->toDateString())->first() ?? new LearningLog(['run_date' => now()->toDateString(), 'kind' => 'deep']);
        if ($log->exists && in_array($log->status, ['queued', 'running'], true)) {
            return $log;
        }
        $log->fill(['status' => 'queued', 'progress' => 'في الطابور', 'error' => null, 'summary' => null, 'applied_rules' => null, 'suggested_knowledge' => null])->save();

        return $log;
    }

    public function process(LearningLog $log): LearningLog
    {
        if ($until = LlmClient::blockedUntil()) {
            return $this->waitForQuota($log, $until);
        }
        $log->update(['status' => 'running', 'progress' => 'يجمع المحادثات…']);

        try {
            $query = Conversation::query()->has('messages', '>=', self::MIN_MESSAGES)->orderByDesc('id');
            if ($log->cursor_id) {
                $query->where('id', '<', $log->cursor_id);
            }
            $convs = $query->limit(400)->get();
            if ($convs->isEmpty()) {
                $log->update(['status' => 'skipped', 'cursor_id' => null, 'progress' => null, 'summary' => 'لا توجد محادثات كافية (4 رسائل فأكثر) للتحليل.']);

                return $log;
            }

            $batches = $this->batches($convs);
            $cap = $this->batchBudget();
            if ($cap < 1) {
                return $this->pauseForChatQuota($log);
            }
            $taken = array_slice($batches, 0, $cap);
            $lessons = ['worked' => [], 'stalled' => [], 'problems' => [], 'rules' => [], 'style' => [], 'knowledge' => []];
            $done = 0;
            $lastId = null;
            $msgCount = 0;
            foreach ($taken as $i => $batch) {
                $log->update(['progress' => 'يقرأ الدفعة '.($i + 1).' من '.count($taken)]);
                $fromWhatsapp = str_contains($batch['text'], 'whatsapp');
                $this->collect($lessons, $this->mapBatch($batch['text'], $fromWhatsapp), $fromWhatsapp);
                $done += count($batch['ids']);
                $msgCount += $batch['messages'];
                $lastId = min($batch['ids']);
            }
            $more = count($batches) > count($taken) || $convs->count() === 400;

            if ($lessons['rules'] === [] && $lessons['worked'] === [] && $lessons['stalled'] === [] && $lessons['problems'] === [] && $lessons['style'] === []) {
                throw new \RuntimeException('تعذّر على النموذج المجاني قراءة الدفعات الآن (ردود فارغة). أعيدي المحاولة بعد دقائق.');
            }

            $log->update(['progress' => 'يدمج الدروس ويصوغ القواعد…']);
            $metrics = $this->metrics($convs);
            try {
                $final = $this->reduce($lessons, $metrics);
            } catch (QuotaExceededException $e) {
                throw $e;
            } catch (Throwable $e) {
                Log::warning('deep_reduce_failed', ['error' => $e->getMessage()]);
                // خطة بديلة: نعرض الدروس المجمّعة كما هي بلا دمج نهائي
                $final = [
                    'summary' => $metrics.' (تعذّر الدمج النهائي فعُرضت الدروس كما جُمعت). ما نجح: '.implode('؛ ', array_slice(array_values(array_unique($lessons['worked'])), 0, 4)).'. ما عطّل: '.implode('؛ ', array_slice(array_values(array_unique($lessons['stalled'])), 0, 4)).'. مشاكل التواصل: '.implode('؛ ', array_slice(array_values(array_unique($lessons['problems'])), 0, 4)).'.',
                    'rules' => array_slice(array_values(array_unique(array_merge($lessons['rules'], $lessons['style']))), 0, 10),
                    'knowledge' => array_slice($lessons['knowledge'], 0, 10),
                ];
            }
            $finalRules = $this->tagWhatsappRules($final['rules'] ?? [], $lessons['style'] ?? []);
            $rules = collect($finalRules)->filter(fn ($r) => is_string($r) && mb_strlen(trim($r)) > 15 && mb_strlen($r) < 400)->map(fn ($r) => trim($r))->unique()->values()->take(12)->all();

            $log->update([
                'conversations_analyzed' => $log->conversations_analyzed + $done,
                'messages_analyzed' => $log->messages_analyzed + $msgCount,
                'summary' => mb_substr((string) ($final['summary'] ?? ''), 0, 4000),
                'applied_rules' => $rules,
                'suggested_knowledge' => array_values(array_slice($final['knowledge'] ?? [], 0, 10)),
                'status' => $rules === [] ? 'skipped' : 'pending',
                'cursor_id' => $more ? $lastId : null,
                'progress' => $more ? 'بقي تاريخ أقدم: اضغطي «تدريب الآن» ليكمل' : null,
            ]);

            return $log;
        } catch (QuotaExceededException $e) {
            if ($e instanceof SpendCapException) {
                $log->update(['status' => 'queued', 'progress' => $e->getMessage()]);

                return $log;
            }

            return $this->waitForQuota($log, $e->resetsAt);
        } catch (Throwable $e) {
            Log::warning('deep_learning_failed', ['error' => $e->getMessage()]);
            $log->update(['status' => 'failed', 'error' => mb_substr($e->getMessage(), 0, 490), 'progress' => null]);

            return $log;
        }
    }

    /** كم دفعة يُسمح بها دون أن نُجوّع ردود الزائرات: كل دفعة طلب، والدمج النهائي طلب إضافي. */
    private function batchBudget(): int
    {
        ['remaining' => $rem, 'limit' => $limit] = LlmClient::quota();
        if (config('jw.llm.key') || ($limit ?? 0) >= 500) {
            return self::MAX_BATCHES; // مزوّد مدفوع أو حصة كبيرة
        }
        $free = ($rem ?? ($limit ?? 50)) - self::CHAT_RESERVE - 2; // 2: الدمج النهائي وهامش

        // الحصة المجهولة (لم نطلب شيئاً اليوم) نفترضها كاملة لكن بسقف صغير
        return max(0, min($rem === null ? 8 : self::MAX_BATCHES, $free));
    }

    /** الحصة اليومية لا تكفي لتدريب دون أن نأخذ من ردود الزائرات: يبقى في الطابور ويعيد المحاولة حين تتحسّن. */
    private function pauseForChatQuota(LearningLog $log): LearningLog
    {
        $log->update(['status' => 'queued', 'progress' => 'متوقف مؤقتاً: بقيت حصة قليلة من الطلبات، وأتركها لردود الزائرات. يستأنف تلقائياً حين تتجدد.']);

        return $log;
    }

    /** مزوّد النموذج حدّ الطلبات مؤقتاً: يبقى التدريب في الطابور ويستأنف تلقائياً بعد انتهاء الحظر. */
    private function waitForQuota(LearningLog $log, int $resetsAt): LearningLog
    {
        $when = now()->setTimestamp($resetsAt)->timezone(config('app.timezone'))->format('H:i');
        $log->update(['status' => 'queued', 'progress' => "مزوّد النموذج (SubQ) حدّ الطلبات مؤقتاً؛ يستأنف التدريب تلقائياً بعد {$when} بتوقيت الخادم."]);

        return $log;
    }

    /** يحذف ما يعرّف بالأشخاص قبل أي إرسال إلى النموذج: أرقام، بريد، روابط، الاسم. */
    public static function redact(string $text, ?string $name = null): string
    {
        $text = preg_replace('~https?://\S+|www\.\S+~u', '[رابط]', $text) ?? $text;
        $text = preg_replace('/[\w.+-]+@[\w-]+\.[\w.-]+/u', '[بريد]', $text) ?? $text;
        $text = preg_replace('/\+?\d[\d\s\-().]{6,}\d/u', '[رقم]', $text) ?? $text;
        if ($name && mb_strlen(trim($name)) >= 2) {
            $text = str_ireplace(trim($name), '[اسم]', $text);
        }

        return $text;
    }

    /**
     * سطر محادثة بتسمية تُميّز كلام الشيخة الحقيقي عن ردود المساعدة،
     * حتى يتعلّم النموذج أسلوبها هي لا أسلوب الآلة.
     */
    public static function line(string $role, string $content, int $limit = 280): string
    {
        $label = match ($role) {
            'user' => 'الزبونة: ',
            'owner' => 'جواهر (كلامها الحقيقي): ',
            default => 'جواهر (المساعدة): ',
        };

        return $label.mb_substr($content, 0, $limit);
    }

    /**
     * @param  Collection<int, Conversation>  $convs
     * @return array<int, array{text:string, ids:array<int,int>, messages:int}>
     */
    private function batches($convs): array
    {
        $batches = [];
        $cur = ['text' => '', 'ids' => [], 'messages' => 0];
        foreach ($convs as $c) {
            $msgs = $c->messages()->orderBy('id')->get(['role', 'content']);
            $lines = $msgs->map(fn ($m) => self::line($m->role, self::redact($m->content, $c->contact_name)))->implode("\n");
            $block = "محادثة ({$c->channel}، {$c->lead_stage}):\n".mb_substr($lines, 0, 3500)."\n\n====\n\n";
            if ($cur['text'] !== '' && mb_strlen($cur['text']) + mb_strlen($block) > self::BATCH_CHARS) {
                $batches[] = $cur;
                $cur = ['text' => '', 'ids' => [], 'messages' => 0];
            }
            $cur['text'] .= $block;
            $cur['ids'][] = $c->id;
            $cur['messages'] += $msgs->count();
        }
        if ($cur['text'] !== '') {
            $batches[] = $cur;
        }

        return $batches;
    }

    /** @return array<string, mixed>|null */
    private function mapBatch(string $text, bool $fromWhatsapp): ?array
    {
        $prefix = PromptBuilder::WA_RULE_PREFIX;
        $waInstruction = $fromWhatsapp ? "- إن جاءت العبارة من محادثة واتساب فابدئيها بالوسم {$prefix} قبل نصّها، لأنها خاصة بواتساب وحده.\n" : '';
        $prompt = <<<TXT
أنتِ مدرّبة تواصل لمساعدة تتكلم باسم الشيخة جواهر. هذه محادثات حقيقية (الأرقام والأسماء محذوفة).
استخرجي بإيجاز شديد (كل بند جملة واحدة، حتى 4 بنود لكل قائمة):
- worked: ما نجح في تقدّم الزبونة أو طمأنتها.
- stalled: ما عطّل التقدّم أو أضاع الزبونة.
- problems: مشاكل تواصل واضحة (سوء فهم، تكرار أسئلة، رسالة بلا رد، ردّ عام لا يفهم حاجتها).
- rules: قواعد أسلوب عملية بصيغة مؤنثة، بلا ضغط ولا تخويف ولا وعود نتائج.
- style: عبارات مميزة من «جواهر (كلامها الحقيقي)» نفسها تستحق أن تتبنّاها المساعدة كما هي (طريقتها في الافتتاح، الدفء، السؤال، التشجيع) — ولا تنشئي أسلوباً من ردود المساعدة.
{$waInstruction}- knowledge: معلومة ناقصة تتكرر السؤال عنها (title/content) ولا تخترعي أسعاراً ولا وعوداً.
أعيدي JSON حصراً: {"worked":[],"stalled":[],"problems":[],"rules":[],"style":[],"knowledge":[{"title":"","content":""}]}

المحادثات:
{$text}
TXT;
        try {
            return $this->parse($this->ask($prompt, 3000));
        } catch (QuotaExceededException $e) {
            throw $e;
        } catch (Throwable $e) {
            Log::warning('deep_batch_failed', ['error' => $e->getMessage()]);

            return null;
        }
    }

    /** النماذج المجانية تتعثّر أحياناً (رد فارغ): نعيد المحاولة حتى 3 مرات قبل الاستسلام. */
    private function ask(string $prompt, int $maxTokens): string
    {
        $last = null;
        for ($i = 0; $i < 3; $i++) {
            try {
                return $this->llm->chat([['role' => 'user', 'content' => $prompt]], null, 0.3, $maxTokens);
            } catch (QuotaExceededException $e) {
                throw $e;
            } catch (Throwable $e) {
                $last = $e;
                if ($i < 2 && ! app()->runningUnitTests()) {
                    sleep(3);
                }
            }
        }

        throw $last;
    }

    /**
     * @param  array<string, array<int, mixed>>  $lessons
     * @param  array<string, mixed>|null  $batch
     */
    private function collect(array &$lessons, ?array $batch, bool $fromWhatsapp = false): void
    {
        foreach (['worked', 'stalled', 'problems', 'rules', 'style'] as $k) {
            foreach ((array) ($batch[$k] ?? []) as $v) {
                if (! is_string($v) || mb_strlen(trim($v)) <= 8) {
                    continue;
                }
                $v = trim($v);
                if ($k === 'style' && $fromWhatsapp && ! str_starts_with($v, PromptBuilder::WA_RULE_PREFIX)) {
                    $v = PromptBuilder::WA_RULE_PREFIX.$v; // كلام الشيخة في واتساب يُحفظ لواتساب وحده
                }
                $lessons[$k][] = $v;
            }
        }
        foreach ((array) ($batch['knowledge'] ?? []) as $k) {
            if (is_array($k) && isset($k['title'], $k['content'])) {
                $lessons['knowledge'][] = ['title' => (string) $k['title'], 'content' => (string) $k['content']];
            }
        }
    }

    /** مقاييس تواصل محسوبة من البيانات لا من النموذج. */
    private function metrics($convs): string
    {
        $unanswered = 0;
        foreach ($convs as $c) {
            $last = $c->messages()->reorder('id', 'desc')->value('role');
            $unanswered += $last === 'user' ? 1 : 0;
        }

        return "من {$convs->count()} محادثة قُرئت: {$unanswered} انتهت برسالة من الزبونة بلا ردّ.";
    }

    /**
     * @param  array<string, array<int, mixed>>  $lessons
     * @return array{summary:string,rules:array<int,string>,knowledge:array<int,array{title:string,content:string}>}
     */
    private function reduce(array $lessons, string $metrics): array
    {
        $pack = [];
        foreach (['worked', 'stalled', 'problems', 'rules', 'style'] as $k) {
            $pack[$k] = array_slice(array_values(array_unique($lessons[$k])), 0, 60);
        }
        $pack['knowledge'] = array_slice($lessons['knowledge'], 0, 20);
        $existing = AssistantSetting::current()->rules ?? [];
        $json = mb_substr(json_encode($pack, JSON_UNESCAPED_UNICODE), 0, 11000);
        $current = $existing === [] ? 'لا شيء' : implode(' | ', array_map(fn ($r) => mb_substr($r, 0, 120), $existing));
        $prefix = PromptBuilder::WA_RULE_PREFIX;

        $prompt = <<<TXT
أنتِ رئيسة تدريب لمساعدة الشيخة جواهر. جُمعت الدروس التالية من قراءة كامل المحادثات (الموقع وواتساب).
المقاييس: {$metrics}
القواعد المطبّقة حالياً (لا تكرّريها): {$current}

ادمجي الدروس بلا تكرار وأعيدي JSON حصراً:
{"summary":"ملخص 4-6 جمل: ما يعمل، وما يعطّل، ومشاكل التواصل الأبرز وكيف نعالجها","rules":["حتى 10 قواعد أسلوب عملية قابلة للتطبيق غداً بصيغة مؤنثة، بلا ضغط ولا تخويف ولا وعود نتائج"],"knowledge":[{"title":"","content":""}]}
في القواعد أولّدي تبنّي بنود «style»: عبارات كلام الشيخة الحقيقية نفسها كما هي أو بتلييف يسير، لأن أسلوبها هي المرجع. إن بدأ البند بـ{$prefix} فاحتفظي بالوسم في أول القاعدة الناتجة لأنه خاص بواتساب. لا تخترعي أسعاراً ولا نتائج ولا معلومات غير موجودة في الدروس.

الدروس:
{$json}
TXT;

        $out = $this->parse($this->ask($prompt, 3000));
        if ($out === null) {
            throw new \RuntimeException('رد غير مفهوم عند الدمج.');
        }

        return $out;
    }

    /**
     * النموذج قد يُسقط وسم [واتساب] أثناء الدمج: نُعيده إلى القاعدة التي تقتبس عبارة الشيخة
     * الموسومة حتى لا تتسرّب قاعدة واتساب إلى ردود الموقع.
     *
     * @param  array<int, mixed>  $rules
     * @param  array<int, mixed>  $styles
     * @return array<int, string>
     */
    private function tagWhatsappRules(array $rules, array $styles): array
    {
        $quotes = collect($styles)
            ->filter(fn ($s) => is_string($s) && str_starts_with($s, PromptBuilder::WA_RULE_PREFIX))
            ->map(fn ($s) => mb_substr($s, mb_strlen(PromptBuilder::WA_RULE_PREFIX)))
            ->map(fn ($s) => mb_substr(trim($s), -24))
            ->filter(fn ($s) => mb_strlen($s) >= 8)
            ->values()
            ->all();

        return collect($rules)
            ->filter(fn ($r) => is_string($r))
            ->map(function (string $r) use ($quotes) {
                $r = trim($r);
                if (str_starts_with($r, PromptBuilder::WA_RULE_PREFIX)) {
                    return $r;
                }
                foreach ($quotes as $quote) {
                    if (str_contains($r, $quote)) {
                        return PromptBuilder::WA_RULE_PREFIX.$r;
                    }
                }

                return $r;
            })
            ->all();
    }

    /** @return array<string, mixed>|null */
    private function parse(string $raw): ?array
    {
        $s = mb_strpos($raw, '{');
        $e = mb_strrpos($raw, '}');
        if ($s === false || $e === false || $e <= $s) {
            return null;
        }
        $d = json_decode(mb_substr($raw, $s, $e - $s + 1), true);

        return is_array($d) ? $d : null;
    }
}
