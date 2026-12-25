<?php

namespace App\Console\Commands;

use App\Application\Learning\DeepLearner;
use App\Domain\Learning\Models\LearningLog;
use App\Infrastructure\Llm\LlmClient;
use Illuminate\Console\Command;

class LearnDeepCommand extends Command
{
    protected $signature = 'jw:learn-deep';

    protected $description = 'ينفّذ تدريباً عميقاً موضوعاً في الطابور (يقرأ كل المحادثات على دفعات).';

    public function handle(DeepLearner $learner): int
    {
        if (LlmClient::blockedUntil()) {
            return self::SUCCESS; // مزوّد النموذج حدّ الطلبات مؤقتاً: ننتظر بلا أي طلب
        }
        $log = LearningLog::where('kind', 'deep')->where('status', 'queued')->oldest('id')->first();
        if (! $log) {
            return self::SUCCESS;
        }
        $log = $learner->process($log);
        $this->info("deep learning #{$log->id}: {$log->status}");

        return self::SUCCESS;
    }
}
