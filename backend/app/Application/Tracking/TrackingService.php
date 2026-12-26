<?php

namespace App\Application\Tracking;

use App\Application\Notification\PushNotifier;
use App\Domain\Conversation\Enums\LeadStage;
use App\Domain\Conversation\Models\Conversation;
use App\Domain\Tracking\Enums\ConversionType;
use App\Domain\Tracking\Models\Conversion;
use App\Domain\Tracking\Models\TrackingEvent;

class TrackingService
{
    public const EVENTS = ['page_view', 'cta_click', 'whatsapp_click', 'chat_open', 'chat_started', 'scroll_depth', 'whatsapp_handoff', 'booking_ready', 'generate_lead', 'consent_granted', 'consent_denied', 'geolocation', 'whatsapp_received'];

    public function event(string $event, ?Conversation $c = null, array $params = [], ?string $token = null, ?array $attribution = null, ?string $visitorId = null): void
    {
        TrackingEvent::create([
            'conversation_id' => $c?->id,
            'session_token' => $token ?? $c?->session_token,
            'visitor_id' => $visitorId,
            'event' => $event,
            'params' => $params ?: null,
            'attribution' => $attribution ?? $c?->attribution,
        ]);
    }

    /** تسجّل تحويلاً مرة واحدة لكل (محادثة، نوع) وتحمل معرّفات النقر لإرسالها إلى Google Ads. */
    public function conversion(Conversation $c, ConversionType $type, ?float $value = null): Conversion
    {
        $a = $c->attribution ?? [];

        $conversion = Conversion::firstOrCreate(
            ['conversation_id' => $c->id, 'type' => $type->value],
            [
                'gclid' => $a['gclid'] ?? null,
                'wbraid' => $a['wbraid'] ?? null,
                'gbraid' => $a['gbraid'] ?? null,
                'value' => $value,
                'occurred_at' => now(),
            ],
        );

        if ($conversion->wasRecentlyCreated) {
            app(SheetsSync::class)->queue($conversion);
        }

        return $conversion;
    }

    /**
     * تسجيل تحويل يدوياً من لوحة التحكم.
     * - «دفعة/حجز» (booked/one_payment): كل استدعاء = دفعة جديدة مستقلة (لأن الزبونة قد تدفع أكثر من مرة،
     *   وكل دفعة تُرسل لـGoogle Ads كتحويل مستقل). أول دفعة = «مشترية أولى»، والثانية فأكثر = «VIP».
     * - الأنواع الأخرى: مرة واحدة لكل (محادثة، نوع) وتُحدَّث قيمتها إن تغيّرت.
     */
    public function recordManual(Conversation $c, ConversionType $type, ?float $value = null): Conversion
    {
        if ($type === ConversionType::Booked) {
            return $this->recordPayment($c, $value);
        }

        $conv = $this->conversion($c, $type, $value);
        if ($value !== null && ! $conv->wasRecentlyCreated) {
            // القيمة تغيّرت: نُعيد كتابة صف الورقة حتى لا يبقى المبلغ القديم في السجل
            $conv->update(['value' => $value, 'sheet_synced_at' => null]);
            app(SheetsSync::class)->queue($conv->refresh());
        }

        return $conv;
    }

    /** دفعة جديدة: صف مستقل + تحديث إجمالي «زبونة دافعة» + تصنيف VIP عند تكرار الدفع. */
    private function recordPayment(Conversation $c, ?float $value): Conversion
    {
        $a = $c->attribution ?? [];
        $payment = Conversion::create([
            'conversation_id' => $c->id,
            'type' => ConversionType::Booked->value,
            'gclid' => $a['gclid'] ?? null,
            'wbraid' => $a['wbraid'] ?? null,
            'gbraid' => $a['gbraid'] ?? null,
            'value' => $value,
            'occurred_at' => now(),
        ]);
        app(SheetsSync::class)->queue($payment);

        $agg = Conversion::where('conversation_id', $c->id)
            ->where('type', ConversionType::Booked->value)
            ->selectRaw('count(*) as n, coalesce(sum(value), 0) as s')
            ->first();
        $count = (int) ($agg->n ?? 0);
        $total = (float) ($agg->s ?? 0);

        // صف مجمّع واحد «زبونة دافعة» يحمل إجمالي المدفوع (money_all — إجراء ثانوي في Google Ads).
        $aggregate = Conversion::where('conversation_id', $c->id)->where('type', ConversionType::PaidCustomer->value)->first();
        if (! $aggregate) {
            $aggregate = Conversion::create([
                'conversation_id' => $c->id,
                'type' => ConversionType::PaidCustomer->value,
                'gclid' => $a['gclid'] ?? null,
                'wbraid' => $a['wbraid'] ?? null,
                'gbraid' => $a['gbraid'] ?? null,
                'value' => $total,
                'occurred_at' => now(),
            ]);
            app(SheetsSync::class)->queue($aggregate);
        } else {
            $aggregate->update(['value' => $total]);
        }

        $c->update(['lead_stage' => LeadStage::Booked->value]);
        if ($count >= 2) {
            $tags = $c->tags ?? [];
            if (! in_array('vip', $tags, true)) {
                $tags[] = 'vip';
                $c->update(['tags' => $tags]);
            }
        }

        $title = $count >= 2 ? "زبونة VIP — دفعة #{$count}" : "دفعة جديدة — أول دفعة";
        $body = ($count >= 2 ? 'دفعة متكررة' : 'سُجّلت أول دفعة')
            .($value !== null ? " بقيمة {$value}" : '')." (إجمالي {$total}) (".$c->ref_code.')';
        app(PushNotifier::class)->notify('payments', $title, $body, '/admin/conversions', 'pay-'.$payment->id);

        return $payment;
    }
}
