<?php

namespace App\Console\Commands;

use App\Application\Health\HealthReport;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

/** فحص صحة دوري (كل نصف ساعة): يحفظ آخر تقرير ويسجّل ما ليس سليماً ليصل إلى المنبّه. */
class HealthCommand extends Command
{
    protected $signature = 'jw:health';

    protected $description = 'فحص صحة النظام (الورقة، المساعدة، واتساب، المجدول)';

    public function handle(HealthReport $health): int
    {
        $report = $health->run();
        Cache::put('jw:health_last', $report, 86400);

        foreach ($report['checks'] as $c) {
            $line = "[{$c['status']}] {$c['label']}: {$c['detail']}";
            $c['status'] === 'ok' ? $this->line($line) : $this->warn($line);
            if ($c['status'] !== 'ok') {
                Log::warning('health_check', ['key' => $c['key'], 'status' => $c['status'], 'detail' => $c['detail']]);
            }
        }

        return $report['status'] === 'fail' ? self::FAILURE : self::SUCCESS;
    }
}
