<?php

namespace App\Http\Controllers\Public;

use App\Domain\Assistant\Models\AssistantSetting;
use App\Http\Controllers\Controller;
use App\Infrastructure\WhatsApp\BridgeClient;
use Illuminate\Support\Facades\Cache;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;

#[Group('Public - Config', description: 'Runtime configuration for the website.', weight: 2)]
class ConfigController extends Controller
{
    #[Endpoint(title: 'Get public site configuration', description: 'Brand name, the WhatsApp number for the call-to-action buttons (taken automatically from the linked WhatsApp bridge when connected, otherwise the saved fallback), assistant name/greeting/disclosure and the GTM container id.')]
    #[Response(200, description: 'Public configuration', type: 'array{brand: array{name: string}, whatsapp_number: ?string, assistant: array{name: string, greeting: ?string, disclosure: ?string}, tracking: array{gtm_id: ?string}, push: array{public_key: ?string}, whatsapp: array{connected: bool, number_source: string}}', examples: [['brand' => ['name' => 'نهلى آل شامان'], 'whatsapp_number' => '212787474293', 'assistant' => ['name' => 'أمينة', 'greeting' => 'أهلاً بكِ', 'disclosure' => 'هذه مساعدة آلية'], 'tracking' => ['gtm_id' => 'GTM-XXXXXXX'], 'push' => ['public_key' => 'B...'], 'whatsapp' => ['connected' => true, 'number_source' => 'bridge']]])]
    public function __invoke(BridgeClient $bridge)
    {
        $s = AssistantSetting::current();
        // حالة الجسر تُقرأ مرة كل 20 ثانية كحدٍّ أقصى (استعلام داخلي سريع بلا كشف أي بيانات).
        $wa = Cache::remember('jw:public:wa_status', 20, function () use ($bridge) {
            $st = $bridge->status(2);

            return [
                'connected' => ($st['state'] ?? '') === 'connected',
                'phone' => preg_replace('/\D+/', '', (string) ($st['phone'] ?? '')) ?: null,
            ];
        });
        // الرقم يُؤخذ تلقائياً من الجسر المرتبط؛ لا حاجة لإدخاله يدوياً من اللوحة.
        $number = ! empty($wa['phone']) ? $wa['phone'] : $s->whatsapp_number;

        return [
            'brand' => ['name' => 'نهلى آل شامان'],
            'whatsapp_number' => $number,
            'assistant' => ['name' => $s->name, 'greeting' => $s->greeting, 'disclosure' => $s->disclosure],
            // محتوى الموقع المحرّر من لوحة الإدارة (CMS) — تُدمجه الواجهة مع نصوصها الافتراضية.
            'content' => ! empty($s->site_content) ? $s->site_content : (object) [],
            'tracking' => ['gtm_id' => config('jw.gtm_id')],
            // مفتاح VAPID العام فقط (ليس سراً): تحتاجه الزائرة للاشتراك بإشعارات المتصفح
            'push' => ['public_key' => config('jw.push.public_key')],
            'whatsapp' => [
                'connected' => (bool) $wa['connected'],
                'number_source' => ! empty($wa['phone']) ? 'bridge' : 'fallback',
            ],
        ];
    }
}
