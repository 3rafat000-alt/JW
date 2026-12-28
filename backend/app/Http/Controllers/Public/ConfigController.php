<?php

namespace App\Http\Controllers\Public;

use App\Application\WhatsApp\WhatsappStatus;
use App\Domain\Assistant\Models\AssistantSetting;
use App\Http\Controllers\Controller;
use Dedoc\Scramble\Attributes\Endpoint;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response;

#[Group('Public - Config', description: 'Runtime configuration for the website.', weight: 2)]
class ConfigController extends Controller
{
    #[Endpoint(title: 'Get public site configuration', description: 'Brand name, the WhatsApp number for the call-to-action buttons (shown only while the bridge is connected; null while disconnected so every WhatsApp control is disabled), assistant name/greeting/disclosure and the GTM container id.')]
    #[Response(200, description: 'Public configuration', type: 'array{brand: array{name: string}, whatsapp_number: ?string, assistant: array{name: string, greeting: ?string, disclosure: ?string}, tracking: array{gtm_id: ?string}, push: array{public_key: ?string}, whatsapp: array{connected: bool, state: string, number_source: string}}', examples: [['brand' => ['name' => 'نهلى آل شامان'], 'whatsapp_number' => '212787474293', 'assistant' => ['name' => 'أمينة', 'greeting' => 'أهلاً بكِ', 'disclosure' => 'هذه مساعدة آلية'], 'tracking' => ['gtm_id' => 'GTM-XXXXXXX'], 'push' => ['public_key' => 'B...'], 'whatsapp' => ['connected' => true, 'state' => 'connected', 'number_source' => 'bridge']]])]
    public function __invoke(WhatsappStatus $whatsapp)
    {
        $s = AssistantSetting::current();
        $wa = $whatsapp->current();
        $connected = (bool) $wa['connected'];
        $bridgePhone = $connected ? $wa['phone'] : null;

        // الرقم يظهر في الموقع فقط والجسر متصل؛ عند الانقطاع يُخفى الرقم وتُعطَّل أزرار واتساب.
        $number = null;
        $source = 'hidden';
        if ($connected) {
            $number = $bridgePhone ?: $s->whatsapp_number;
            $source = $bridgePhone ? 'bridge' : 'fallback';
        }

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
                'connected' => $connected,
                'state' => (string) $wa['state'],
                'number_source' => $source,
            ],
        ];
    }
}
