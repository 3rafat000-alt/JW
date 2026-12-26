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
    #[Endpoint(title: 'Get public site configuration', description: 'Brand name, the WhatsApp number for the call-to-action buttons, assistant name/greeting/disclosure and the GTM container id.')]
    #[Response(200, description: 'Public configuration', type: 'array{brand: array{name: string}, whatsapp_number: ?string, assistant: array{name: string, greeting: ?string, disclosure: ?string}, tracking: array{gtm_id: ?string}}', examples: [['brand' => ['name' => 'نهلى آل شامان'], 'whatsapp_number' => '+965 1234 5678', 'assistant' => ['name' => 'نور', 'greeting' => 'أهلاً بكِ', 'disclosure' => 'هذه مساعدة آلية'], 'tracking' => ['gtm_id' => 'GTM-XXXXXXX']]])]
    public function __invoke(BridgeClient $bridge)
    {
        $s = AssistantSetting::current();

        return [
            'brand' => ['name' => 'نهلى آل شامان'],
            'whatsapp_number' => $s->whatsapp_number,
            'assistant' => ['name' => $s->name, 'greeting' => $s->greeting, 'disclosure' => $s->disclosure],
            'tracking' => ['gtm_id' => config('jw.gtm_id')],
            // مفتاح VAPID العام فقط (ليس سراً): تحتاجه الزائرة للاشتراك بإشعارات المتصفح
            'push' => ['public_key' => config('jw.push.public_key')],
            // هل جسر واتساب متصل الآن؟ (يُسأل لوحة الزائرة لتوضيح إمكانية تأكيد وصول رسالتها)
            'whatsapp' => [
                'connected' => Cache::remember('jw:public:wa_connected', 20, fn () => ($bridge->status(2)['state'] ?? '') === 'connected'),
            ],
        ];
    }
}
