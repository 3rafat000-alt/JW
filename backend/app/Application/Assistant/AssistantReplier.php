<?php

namespace App\Application\Assistant;

use App\Domain\Assistant\Models\AssistantSetting;
use App\Infrastructure\Llm\LlmClient;
use App\Infrastructure\Retrieval\ArabicText;
use App\Infrastructure\Retrieval\KeywordRetriever;
use Illuminate\Support\Facades\Log;
use Throwable;

class AssistantReplier
{
    /** تُقارن بعد التطبيع (بلا همزات/تشكيل) لتلتقط كل صيغ الكتابة. */
    private const CRISIS = ['انتحر', 'اقتل نفسي', 'اموت', 'ابي اموت', 'اذي نفسي', 'اؤذي نفسي', 'انهي حياتي', 'اخلص من حياتي', 'يضربني', 'يعنفني', 'يهددني بالقتل', 'اغتصاب', 'تعذيب'];

    public function __construct(
        private LlmClient $llm,
        private KeywordRetriever $retriever,
        private PromptBuilder $prompts,
    ) {}

    public function isCrisis(string $text): bool
    {
        $t = ArabicText::normalize($text);
        foreach (self::CRISIS as $w) {
            if (str_contains($t, ArabicText::normalize($w))) {
                return true;
            }
        }

        return false;
    }

    /**
     * @param  array<int, array{role:string,content:string}>  $history  آخر الرسائل بصيغة user/assistant
     * @param  ?array<string, mixed>  $intake  ملف الاستقبال المحفوظ (اسم، موضوع، هدف…)
     * @return array{reply:string, sources:array, crisis:bool, fallback:bool, booking:?array{name:string,topic:string}}
     */
    public function reply(AssistantSetting $s, array $history, string $channel = 'web', ?string $topic = null, ?array $intake = null): array
    {
        $last = collect($history)->where('role', 'user')->last()['content'] ?? '';

        if ($this->isCrisis($last)) {
            return [
                'reply' => 'أسمعكِ، وكلامكِ يهمّني فعلاً. سلامتكِ أولاً: إن كنتِ في خطر الآن فاتصلي بجهة الطوارئ في بلدكِ أو اطلبي شخصاً تثقين به ليكون بجانبكِ. وسأنبّه الشيخة فوراً لتتواصل معكِ بنفسها.',
                'sources' => [], 'crisis' => true, 'fallback' => false, 'booking' => null,
            ];
        }

        // السياق للبحث: آخر رسالتين من السائلة لتغطية المتابعات القصيرة.
        $query = collect($history)->where('role', 'user')->take(-2)->pluck('content')->implode(' ');
        $sources = $this->retriever->search($query, config('jw.rag.top_k'));

        $messages = $this->prompts->build($s, $sources, array_slice($history, -12), $channel, $topic, $intake);

        try {
            $maxTokens = max(200, (int) ($s->max_reply_chars / 1.6));
            $text = $this->llm->chat($messages, $s->model, $s->temperature, $maxTokens);
            [$text, $booking] = $this->extractBooking($text);

            // النماذج المجانية قد تكرّر ردّها السابق وتتجاهل الرسالة الجديدة: نعيد المحاولة مرة بتنبيه صريح، ثم نرد بجملة دافئة قصيرة.
            $previous = $this->lastAssistant($history);
            if ($previous !== null && $this->isRepeat($text, $previous)) {
                $messages[] = ['role' => 'system', 'content' => 'تنبيه: ردّكِ الأخير كان مكرّراً حرفياً لردّكِ السابق «'.mb_substr($previous, 0, 160).'». لا تكرّريه. اقرئي رسالتها الأخيرة «'.mb_substr($last, 0, 160).'» وردّي عليها هي بجملة أو جملتين جديدتين، ثم اسألي سؤالاً واحداً يتقدّم بالمحادثة.'];
                $text = $this->llm->chat($messages, $s->model, min(1.0, $s->temperature + 0.2), $maxTokens);
                [$text, $booking] = $this->extractBooking($text);
                if ($this->isRepeat($text, $previous)) {
                    $text = $this->warmFollowUp($last);
                    $booking = null;
                }
            }

            return ['reply' => mb_substr($text, 0, max(200, $s->max_reply_chars * 2)), 'sources' => $sources, 'crisis' => false, 'fallback' => false, 'booking' => $booking];
        } catch (Throwable $e) {
            Log::warning('assistant_reply_failed', ['error' => $e->getMessage()]);

            return [
                'reply' => $this->offlineAnswer($last) ?? 'هلا والله فيج 🤍 النظام عندي ثقيل شوي هالحين، بس كلامج وصل ومهم عندي. اكتبي لي مرة ثانية بعد لحظة، أو كمّلي مع الشيخة نهلى مباشرة على واتساب من الزر تحت.',
                'sources' => [], 'crisis' => false, 'fallback' => true, 'booking' => null,
            ];
        }
    }

    /**
     * أجوبة جاهزة وصادقة لأكثر الأسئلة تكراراً، تُستعمل فقط حين يتعطل النموذج (انتهاء الحصة أو خطأ)،
     * حتى لا تُترك زائرة سألت عن السعر أو سير الجلسة باعتذار فارغ. نصوصها من أسئلة الموقع الشائعة نفسها.
     */
    private function offlineAnswer(string $text): ?string
    {
        $t = ArabicText::normalize($text);
        $has = fn (array $needles) => collect($needles)->contains(fn ($n) => str_contains($t, ArabicText::normalize($n)));

        if ($has(['تكلفه', 'تكلفة', 'سعر', 'كم تستغرق', 'المده', 'كم المبلغ', 'بكم'])) {
            return 'أبشري 🤍 السعر والمدة نخبرج بهم بوضوح على واتساب قبل أي حجز، ولا يُطلب منج أي مبلغ قبل ما توافقين. اضغطي زر واتساب تحت وتتواصلين مع الشيخة نهلى مباشرة.';
        }
        if ($has(['كيف تتم', 'كيف الجلسه', 'سريه', 'خصوصيه', 'سري'])) {
            return 'الجلسة فردية وسرّية 🤍 تكتبين لنا اللي يشغلج بكلماتج، نحدد معج وقت يناسبج، وبعدها تتكلمين مع الشيخة نهلى. وكلامج يبقى بيننا ولا نشاركه مع أحد.';
        }
        if ($has(['مشكله', 'احكي', 'احكيلك', 'عندي'])) {
            return 'أسمعج 🤍 اكتبي لي اللي صار بكلماتج، وإذا تحبين تكملين مع الشيخة نهلى مباشرة اضغطي زر واتساب تحت وتتواصل معج بنفسها.';
        }

        return null;
    }

    /** @param array<int, array{role:string,content:string}> $history */
    private function lastAssistant(array $history): ?string
    {
        $m = collect($history)->where('role', 'assistant')->last();

        return $m['content'] ?? null;
    }

    /** مكرّر إن طابق الردّ السابق بنسبة ≥ 85% (بعد التطبيع). */
    private function isRepeat(string $a, string $b): bool
    {
        $a = ArabicText::normalize($a);
        $b = ArabicText::normalize($b);
        if ($a === '' || $b === '') {
            return false;
        }
        similar_text($a, $b, $pct);

        return $pct >= 85.0;
    }

    /** رد دافئ قصير يتقدّم بالمحادثة حين يعجز النموذج عن ردّ جديد. */
    private function warmFollowUp(string $last): string
    {
        $t = ArabicText::normalize($last);
        foreach (['مرحبا', 'هلا', 'سلام', 'اهلا', 'صباح', 'مساء'] as $g) {
            if (str_contains($t, $g)) {
                return 'هلا والله فيج 🤍 تفضلي، احكي لي شو اللي شاغل بالج وأنا أسمعج.';
            }
        }

        return 'أسمعج 🤍 كمّلي لي شو صار، ومن وين بدأ الموضوع؟';
    }

    /**
     * يفصل وسم الحجز الخفي [[BOOK|الاسم|الملخص]] عن نص الرد (لا يظهر للسائلة أبداً).
     *
     * @return array{0:string, 1:?array{name:string,topic:string}}
     */
    private function extractBooking(string $text): array
    {
        $booking = null;
        if (preg_match('/\[\[\s*BOOK\s*\|([^|\]]*)\|([^\]]*)\]\]/u', $text, $m)) {
            $name = trim($m[1]);
            $booking = [
                'name' => mb_substr($name !== '' && $name !== 'زائرة' ? $name : '', 0, 60),
                'topic' => mb_substr(trim($m[2]), 0, 300),
            ];
        }
        $clean = trim((string) preg_replace('/\[\[[^\]]*\]\]/u', '', $text));

        return [$clean !== '' ? $clean : $text, $booking];
    }
}
