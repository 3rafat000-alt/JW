<?php

namespace App\Application\Health;

use App\Application\Tracking\SheetsSync;
use App\Domain\Assistant\Models\AssistantSetting;
use App\Domain\Learning\Models\LearningLog;
use App\Domain\Tracking\Models\GoogleSheetConnection;
use App\Infrastructure\Llm\OpenRouterClient;
use App\Infrastructure\WhatsApp\BridgeClient;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;

/**
 * فحص صحة شامل بلغة المالكة: كل بند له حالة (ok | warn | fail) وسبب مفهوم وما يلزم فعله.
 * يعمل على الطلب من اللوحة وكل نصف ساعة بالجدولة (الإخفاقات تُسجَّل ليراها المنبّه).
 */
class HealthReport
{
    public const HEARTBEAT_KEY = 'jw:scheduler_heartbeat';

    public function __construct(private SheetsSync $sheets, private BridgeClient $bridge) {}

    /** @return array{status:string, checked_at:string, checks:array<int, array{key:string,label:string,status:string,detail:string}>} */
    public function run(): array
    {
        $checks = [$this->sheetsCheck(), $this->llmCheck(), $this->whatsappCheck(), $this->schedulerCheck(), $this->learningCheck()];
        $worst = collect($checks)->contains('status', 'fail') ? 'fail' : (collect($checks)->contains('status', 'warn') ? 'warn' : 'ok');

        return ['status' => $worst, 'checked_at' => now()->toIso8601String(), 'checks' => $checks];
    }

    private function check(string $key, string $label, string $status, string $detail): array
    {
        return compact('key', 'label', 'status', 'detail');
    }

    private function sheetsCheck(): array
    {
        $label = 'الورقة وGoogle Ads';
        $conn = GoogleSheetConnection::active();
        if (! $conn) {
            return $this->check('sheets', $label, 'warn', 'الورقة غير مربوطة بعد: الإحالات لا تصل إلى Google Ads. اربطيها من صفحة التحويلات.');
        }
        if ($conn->last_error) {
            return $this->check('sheets', $label, 'fail', 'فشلت آخر كتابة: '.$conn->last_error);
        }
        $pending = $this->sheets->pendingCount();
        if ($pending > 0 && (! $conn->last_synced_at || $conn->last_synced_at->lt(now()->subMinutes(30)))) {
            return $this->check('sheets', $label, 'warn', "$pending إحالة بانتظار الكتابة منذ أكثر من 30 دقيقة (ستُعاد المحاولة تلقائياً كل 5 دقائق).");
        }

        return $this->check('sheets', $label, 'ok', $pending ? "$pending قيد الكتابة الآن." : 'كل الإحالات مكتوبة في الورقة.');
    }

    private function llmCheck(): array
    {
        $label = 'ردود المساعدة';
        $failed = $this->countLog('assistant_reply_failed', now()->subHours(6));
        $credits = $this->countLog('"status":402', now()->subDay());

        if ($until = OpenRouterClient::blockedUntil()) {
            return $this->check('llm', $label, 'warn', 'انتهى حدّ الطلبات المجانية اليومي لدى OpenRouter (50 طلباً)؛ يرى الزوار رسالة اعتذار حتى التجديد عند '.gmdate('H:i', $until).' UTC. شحن 10 دولارات يرفعه إلى 1000 طلب مجاني يومياً.');
        }

        // النموذج المجاني وحده (قرار المالكة): أخطاء 402 القديمة لا تعني مشكلة، فلا إنذار كاذب.
        $model = (string) (AssistantSetting::current()->model ?: config('jw.openrouter.model'));
        $freeOnly = (str_starts_with($model, 'openrouter/free') || str_ends_with($model, ':free')) && config('jw.openrouter.fallback_models', []) === [];

        if ($credits > 0 && ! $freeOnly) {
            return $this->check('llm', $label, 'warn', 'رصيد OpenRouter لا يكفي للنموذج المدفوع، فتعمل المساعدة بالنموذج المجاني (جودة أقل). اشحني الرصيد من openrouter.ai/settings/credits.');
        }
        if ($failed > 5) {
            return $this->check('llm', $label, 'fail', "تعذّر الرد $failed مرة خلال 6 ساعات؛ الزبونات يرين رسالة اعتذار.");
        }
        if ($failed > 0) {
            return $this->check('llm', $label, 'warn', "تعذّر الرد $failed مرة خلال 6 ساعات.");
        }

        return $this->check('llm', $label, 'ok', 'لا إخفاقات في الردود خلال 6 ساعات.');
    }

    private function whatsappCheck(): array
    {
        $label = 'واتساب';
        $state = (string) ($this->bridge->status()['state'] ?? 'disconnected');

        return $state === 'connected' || $state === 'open'
            ? $this->check('whatsapp', $label, 'ok', 'الجسر متصل ويستقبل الرسائل.')
            : $this->check('whatsapp', $label, 'fail', 'الجسر غير متصل: لن تصل رسائل واتساب إلى المساعدة. افتحي «ربط واتساب» وامسحي الرمز.');
    }

    private function schedulerCheck(): array
    {
        $label = 'المهام التلقائية';
        $beat = Cache::get(self::HEARTBEAT_KEY);
        if (! $beat) {
            return $this->check('scheduler', $label, 'warn', 'لم تسجّل المهام التلقائية أي تشغيل بعد.');
        }

        return now()->timestamp - (int) $beat > 900
            ? $this->check('scheduler', $label, 'fail', 'المجدول متوقف منذ أكثر من 15 دقيقة (المزامنة والتدريب اليومي لن يعملا).')
            : $this->check('scheduler', $label, 'ok', 'المجدول يعمل.');
    }

    private function learningCheck(): array
    {
        $pending = LearningLog::where('status', 'pending')->count();

        return $pending
            ? $this->check('learning', 'تدريب المساعدة', 'warn', "$pending مجموعة قواعد بانتظار موافقتكِ في صفحة التدريب.")
            : $this->check('learning', 'تدريب المساعدة', 'ok', 'لا قواعد معلّقة.');
    }

    /** يعدّ أسطر السجل الحديثة التي تحوي نصاً معيّناً (يقرأ ذيل الملف فقط). */
    private function countLog(string $needle, Carbon $since): int
    {
        $file = storage_path('logs/laravel.log');
        if (! is_readable($file)) {
            return 0;
        }
        $size = filesize($file);
        $h = fopen($file, 'r');
        fseek($h, max(0, $size - 400_000));
        $count = 0;
        while (($line = fgets($h)) !== false) {
            if (str_contains($line, $needle) && preg_match('/^\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\]/', $line, $m) && $m[1] >= $since->format('Y-m-d H:i:s')) {
                $count++;
            }
        }
        fclose($h);

        return $count;
    }
}
