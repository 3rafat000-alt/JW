<?php

namespace App\Console\Commands;

use App\Application\Learning\DailyLearner;
use App\Domain\Learning\Models\LearningLog;
use Illuminate\Console\Command;

/** التدريب اليومي: يحلّل محادثات الأمس ويطبّق قواعد أسلوب جديدة تلقائياً. */
class LearnDaily extends Command
{
    protected $signature = 'jw:learn {--day= : تاريخ بصيغة Y-m-d بدل الأمس} {--force= : إعادة التحليل لو كان اليوم مدرَّباً}';

    protected $description = 'تحليل محادثات الأمس وتحديث أسلوب المساعد تلقائياً';

    public function handle(DailyLearner $learner): int
    {
        $day = $this->option('day');
        if ($this->option('force') && $day) {
            LearningLog::whereDate('run_date', $day)->delete();
        }

        $log = $learner->run($day);

        $this->info("اليوم: {$log->run_date->toDateString()} · الحالة: {$log->status}");
        $this->line('محادثات: '.$log->conversations_analyzed.' · رسائل: '.$log->messages_analyzed);
        if ($log->summary) {
            $this->newLine();
            $this->line($log->summary);
        }
        if ($log->applied_rules) {
            $this->newLine();
            $this->info('القواعد المطبّقة: '.count($log->applied_rules));
        }

        return $log->status === 'failed' ? self::FAILURE : self::SUCCESS;
    }
}
