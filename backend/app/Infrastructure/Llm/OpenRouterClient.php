<?php

namespace App\Infrastructure\Llm;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class OpenRouterClient
{
    /** حدّ أدنى لرموز الإخراج للنماذج المجانية: نماذج «التفكير» تستهلك جزءاً منها قبل كتابة الرد، فالحدّ الصغير يعطي ردّاً فارغاً. */
    private const MIN_OUTPUT_TOKENS_FREE = 1200;

    public const BLOCKED_UNTIL = 'jw:llm_blocked_until';

    public const REMAINING = 'jw:llm_remaining';

    public const LIMIT = 'jw:llm_limit';

    /** @return array{remaining: ?int, limit: ?int} آخر ما أخبرنا به OpenRouter عن الحصة اليومية المتبقية. */
    public static function quota(): array
    {
        return ['remaining' => Cache::get(self::REMAINING), 'limit' => Cache::get(self::LIMIT)];
    }

    /** وقت (Unix) تجديد الحدّ اليومي المجاني إن كان منتهياً الآن، وإلا null. */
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
    public function chat(array $messages, ?string $model = null, float $temperature = 0.6, int $maxTokens = 500): string
    {
        $key = config('jw.openrouter.key');
        if (! $key) {
            throw new RuntimeException('OPENROUTER_API_KEY غير مضبوط.');
        }

        if ($until = self::blockedUntil()) {
            throw new QuotaExceededException($until);
        }

        $models = array_values(array_filter([
            $model ?: config('jw.openrouter.default_model'),
            ...config('jw.openrouter.fallback_models', []),
            // محاولة أخيرة: الموجّه التلقائي قد يختار نموذجاً مختلفاً في كل طلب.
            config('jw.openrouter.default_model'),
        ]));

        $last = 'تعذّر الوصول إلى النموذج.';
        foreach ($models as $i => $m) {
            try {
                return $this->attempt($key, $m, $messages, $temperature, $this->outputBudget($m, $maxTokens));
            } catch (QuotaExceededException $e) {
                throw $e;
            } catch (RuntimeException $e) {
                $last = $e->getMessage();
                Log::notice('openrouter_attempt_failed', ['attempt' => $i + 1, 'model' => $m, 'error' => $last]);
            }
        }

        throw new RuntimeException($last);
    }

    /** النماذج المدفوعة تُطلب بالسقف المطلوب فقط (أقل كلفة وأقل احتياجاً للرصيد)، والمجانية بحدّ أدنى للتفكير. */
    private function outputBudget(string $model, int $requested): int
    {
        $free = str_starts_with($model, 'openrouter/free') || str_ends_with($model, ':free');

        return $free ? max($requested, self::MIN_OUTPUT_TOKENS_FREE) : max($requested, 300);
    }

    /** @param  array<int, array{role:string,content:string}>  $messages */
    private function attempt(string $key, string $model, array $messages, float $temperature, int $maxTokens): string
    {
        $payload = [
            'model' => $model,
            'messages' => $messages,
            'temperature' => $temperature,
            'max_tokens' => $maxTokens,
        ];
        if ($effort = config('jw.openrouter.reasoning_effort')) {
            $payload['reasoning'] = ['effort' => $effort];
        }

        $response = Http::withToken($key)
            ->withHeaders(['HTTP-Referer' => config('jw.frontend_url'), 'X-Title' => 'JW Assistant'])
            ->timeout(config('jw.openrouter.timeout'))
            ->retry(1, 600, throw: false)
            ->post(rtrim(config('jw.openrouter.base_url'), '/').'/chat/completions', $payload);

        if ($response->status() === 429 && str_contains($response->body(), 'free-models-per-day')) {
            $reset = (int) floor(((int) $response->header('X-RateLimit-Reset')) / 1000) ?: strtotime('tomorrow 00:00 UTC');
            Cache::put(self::BLOCKED_UNTIL, $reset, max(60, $reset - time()));
            Log::warning('openrouter_free_daily_limit', ['resets_at' => gmdate('c', $reset)]);
            throw new QuotaExceededException($reset);
        }

        if ($response->failed()) {
            Log::warning('openrouter_failed', ['status' => $response->status(), 'body' => mb_substr($response->body(), 0, 300)]);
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
