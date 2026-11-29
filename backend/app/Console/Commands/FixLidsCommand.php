<?php

namespace App\Console\Commands;

use App\Application\Notification\OwnerAlerts;
use App\Domain\Conversation\Models\Conversation;
use App\Domain\Conversation\Models\Message;
use App\Infrastructure\WhatsApp\BridgeClient;
use Illuminate\Console\Command;

class FixLidsCommand extends Command
{
    protected $signature = 'jw:fix-lids {--dry : يعرض ما سيتغيّر دون تنفيذ}';

    protected $description = 'يحوّل محادثات واتساب المحفوظة بمعرّف LID (14–15 رقماً) إلى أرقام هواتف حقيقية، ويدمج المكرر، ويحذف محادثة رقم المالكة.';

    public function handle(BridgeClient $bridge, OwnerAlerts $alerts): int
    {
        $convs = Conversation::where('channel', 'whatsapp')->where('contact_is_lid', false)->whereRaw('length(contact_phone) >= 14')->get();
        if ($convs->isEmpty()) {
            $this->info('لا محادثات بمعرّف LID.');

            return self::SUCCESS;
        }

        $map = $bridge->resolve($convs->pluck('contact_phone')->all());
        if ($map === null) {
            $this->error('الجسر غير متصل: تعذّر تحويل المعرّفات الآن.');

            return self::FAILURE;
        }

        $dry = (bool) $this->option('dry');
        $stats = ['resolved' => 0, 'merged' => 0, 'owner_removed' => 0, 'unresolved' => 0];
        foreach ($convs as $c) {
            $phone = $map[$c->contact_phone] ?? null;
            if (! $phone) {
                $stats['unresolved']++;
                $dry || $c->forceFill(['contact_is_lid' => true])->saveQuietly(); // يبقى مراسَلاً عبر @lid

                continue;
            }
            if ($alerts->isOwner($phone)) {
                $stats['owner_removed']++;
                if (! $dry) {
                    Message::where('conversation_id', $c->id)->delete();
                    $c->delete();
                }

                continue;
            }
            $existing = Conversation::where('channel', 'whatsapp')->where('contact_phone', $phone)->where('id', '!=', $c->id)->first();
            if ($existing) {
                $stats['merged']++;
                if (! $dry) {
                    Message::where('conversation_id', $c->id)->update(['conversation_id' => $existing->id]);
                    $existing->forceFill(['last_message_at' => max($existing->last_message_at, $c->last_message_at), 'contact_name' => $existing->contact_name ?: $c->contact_name])->saveQuietly();
                    $c->delete();
                }

                continue;
            }
            $stats['resolved']++;
            $dry || $c->forceFill(['contact_phone' => $phone, 'contact_is_lid' => false])->saveQuietly();
        }

        $this->info(($dry ? '[معاينة] ' : '').json_encode($stats, JSON_UNESCAPED_UNICODE));

        return self::SUCCESS;
    }
}
