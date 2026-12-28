<?php

namespace App\Console\Commands;

use App\Application\Ads\WhatsappAdsGuard;
use Illuminate\Console\Command;

/** حارس إعلانات واتساب (كل دقيقة عبر المجدول): يوقف/يستأنف حملات Google Ads بحسب اتصال واتساب. */
class WhatsappAdsGuardCommand extends Command
{
    protected $signature = 'jw:whatsapp-guard';

    protected $description = 'إيقاف حملات Google Ads عند انقطاع واتساب واستئناف ما أوقفه الحارس عند عودته';

    public function handle(WhatsappAdsGuard $guard): int
    {
        $status = $guard->run();
        $this->line('حارس الإعلانات: '.(string) ($status['status'] ?? 'unknown').' · واتساب: '.((bool) ($status['whatsapp_connected'] ?? false) ? 'متصل' : 'غير متصل'));

        return self::SUCCESS;
    }
}
