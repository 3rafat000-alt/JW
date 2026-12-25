<?php

namespace App\Infrastructure\Llm;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

/**
 * عميل النماذج الموحّد — متوافق مع OpenAI Chat Completions.
 * المزوّد الافتراضي: SubQ (https://api.subq.ai/v1) — النموذج يُختار من اللوحة أو من config/jw.php (jw.llm).
 *
 * ملاحظات SubQ Savant:
 *  - temperature مثبّتة على 1: تُحذف من الطلب ما لم يُضبط LLM_SEND_TEMPERATURE=true.
 *  - reasoning_effort: low | high | max (افتراضي low للردود القصيرة).
 *  - max_tokens يشمل رموز التفكير: سقف صغير يعطي ردّاً فارغاً، لذا له حدّ أدنى مرتفع.
 */
class LlmClient
{
    public const BLOCKED_UNTIL = 'jw:llm_blocked_until';

    public const REMAINING = 'jw:llm_remaining';

    public const LIMIT = 'jw:llm_limit';

    /** حدّ أدنى لرموز الإخراج لنماذج الاستدلال (التفكير يستهلك جزءاً من السقف قبل كتابة الرد). */
    private const MIN_OUTPUT_TOKENS_REASONING = 16000;

    /** @return array{remaining: ?int, limit: ?int} آخر ما أخبرنا به المزوّد عن الحصة المتبقية. */
    public static function quota(): array
    {
        return ['remaining' => Cache::get(self::REMAINING), 'limit' => Cache::get(self::LIMIT)];
    }

    /** وقت (Unix) انتهاء الحظر المؤقت على الطلبات إن كان قائماً الآن، وإلا null. */
    public static function blockedUntil(): ?int
    {
        $t = (int) Cache::get(self::BLOCKED_UNTIL, 0);

        return $t > time() ? $t : null;
    }

    /**
     * يحاول النموذج المطلوب ثم النماذج البديلة المضبوطة؛ الرد الفارغ أو فشل الطلب ينتقل للمحاولة التالية.
     *
     * @param  array<int, array{role:string,content:string}>  $messages
     */
    public function chat(array $messages, ?string $model = null, float $temperature = 1.0, int $maxTokens = 500): string
    {
        $key = (string) config('jw.llm.key');
        if ($key === '') {
            throw new RuntimeException('مفتاح SubQ غير مضبوط (SUBQ_API_KEY).');
        }

        if ($until = self::blockedUntil()) {
            throw new QuotaExceededException($until);
        }

        $models = array_values(array_unique(array_filter([
            $model ?: config('jw.llm.default_model'),
            ...config('jw.llm.fallback_models', []),
            // محاولة أخيرة: النموذج الافتراضي المضبوط في الإعدادات.
            config('jw.llm.default_model'),
        ])));

        $last = 'تعذّر الوصول إلى النموذج.';
        foreach ($models as $i => $m) {
            try {
                return $this->attempt($key, $m, $messages, $temperature, $this->outputBudget($m, $maxTokens));
            } catch (QuotaExceededException $e) {
                throw $e;
            } catch (RuntimeException $e) {
                $last = $e->getMessage();
                Log::notice('llm_attempt_failed', ['attempt' => $i + 1, 'model' => $m, 'error' => $last]);
            }
        }

        throw new RuntimeException($last);
    }

    /** النماذج التي تفكّر قبل الإجابة تحتاج سقف رموز أكبر كي لا تُستهلك كلها في التفكير. */
    private function outputBudget(string $model, int $requested): int
    {
        if ($this->isReasoningModel($model)) {
            return max($requested, (int) config('jw.llm.max_tokens_floor', self::MIN_OUTPUT_TOKENS_REASONING));
        }

        return max($requested, 300);
    }

    private function isReasoningModel(string $model): bool
    {
        return str_starts_with($model, 'subq-') || str_contains((string) config('jw.llm.base_url'), 'subq.ai');
    }

    /** @param  array<int, array{role:string,content:string}>  $messages */
    private function attempt(string $key, string $model, array $messages, float $temperature, int $maxTokens): string
    {
        $payload = [
            'model' => $model,
            'messages' => $messages,
            'max_tokens' => $maxTokens,
        ];

        // SubQ Savant يثبّت temperature على 1 ويحذفها إن لم تُرسل؛ نرسلها فقط إذا فعّل المالك ذلك.
        if (config('jw.llm.send_temperature')) {
            $payload['temperature'] = $temperature;
        }
        if ($effort = config('jw.llm.reasoning_effort')) {
            $payload['reasoning_effort'] = $effort;
        }

        $response = Http::withToken($key)
            ->acceptJson()
            ->timeout((int) config('jw.llm.timeout', 90))
            ->retry(1, 600, throw: false)
            ->post(rtrim((string) config('jw.llm.base_url'), '/').'/chat/completions', $payload);

        if ($response->status() === 429) {
            $retryAfter = (int) ($response->header('Retry-After') ?: 60);
            $reset = time() + max(30, min(3600, $retryAfter));
            Cache::put(self::BLOCKED_UNTIL, $reset, max(30, $reset - time()));
            Log::warning('llm_rate_limited', ['status' => 429, 'resets_at' => gmdate('c', $reset)]);
            throw new QuotaExceededException($reset);
        }

        if ($response->failed()) {
            Log::warning('llm_failed', ['status' => $response->status(), 'body' => mb_substr($response->body(), 0, 300)]);
            throw new RuntimeException('تعذّر الوصول إلى النموذج.');
        }

        if ($response->header('X-RateLimit-Remaining') !== '') {
            Cache::put(self::REMAINING, (int) $response->header('X-RateLimit-Remaining'), 3600);
            Cache::put(self::LIMIT, (int) $response->header('X-RateLimit-Limit'), 3600);
        }

        $text = trim((string) $response->json('choices.0.message.content'));
        if ($text === '') {
            throw new RuntimeException('رد فارغ من النموذج.');
        }

        return $text;
    }
}
