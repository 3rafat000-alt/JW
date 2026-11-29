<?php

namespace App\Console\Commands;

use App\Application\Health\HealthReport;
use App\Application\Tracking\SheetsSync;
use App\Domain\Tracking\Models\GoogleSheetConnection;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Throwable;

/** مزامنة ذاتية الإصلاح: يكتب ما فاتته الكتابة الفورية، ويعيد اختبار الاتصال إن كان آخر خطأ عالقاً. يعمل كل 5 دقائق. */
class SheetsSyncCommand extends Command
{
    protected $signature = 'jw:sheets-sync';

    protected $description = 'كتابة الإحالات المتأخرة في الورقة (تلقائي كل 5 دقائق)';

    public function handle(SheetsSync $sync): int
    {
        Cache::put(HealthReport::HEARTBEAT_KEY, now()->timestamp, 3600);

        $conn = GoogleSheetConnection::active();
        if (! $conn) {
            return self::SUCCESS;
        }

        try {
            if ($conn->last_error) {
                $sync->test($conn); // يتأكد من الوصول ويعيد إنشاء تبويب Ads/العناوين إن حُذفت
            }
        } catch (Throwable $e) {
            $this->warn('ما زال الاتصال فاشلاً: '.$e->getMessage());

            return self::SUCCESS; // يُعاد بعد 5 دقائق؛ الخطأ ظاهر في فحص الصحة
        }

        $r = $sync->backfill(100);
        $this->info("كُتب {$r['sent']} · تعذّر {$r['failed']} · المتبقي ".$sync->pendingCount());

        return self::SUCCESS;
    }
}
