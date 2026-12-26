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

    /** تسجيل تحويل يدوياً من لوحة التحكم (يحدّث القيمة إن وُجد مسبقاً، ويرفع مرحلة العميلة عند الحجز). */
    public function recordManual(Conversation $c, ConversionType $type, ?float $value = null): Conversion
    {
        $conv = $this->conversion($c, $type, $value);
        if ($value !== null && ! $conv->wasRecentlyCreated) {
            // القيمة تغيّرت: نُعيد كتابة صف الورقة حتى لا يبقى المبلغ القديم في السجل
            $conv->update(['value' => $value, 'sheet_synced_at' => null]);
            app(SheetsSync::class)->queue($conv->refresh());
        }
        if ($type === ConversionType::Booked) {
            $c->update(['lead_stage' => LeadStage::Booked->value]);
            app(PushNotifier::class)->notify('payments', 'دفعة جديدة', 'سُجّلت أول دفعة'.($value !== null ? ' بقيمة '.$value : '').' ('.$c->ref_code.')', '/admin/conversions', 'pay-'.$c->id);
            // أول دفعة (one_payment) تفتح أيضاً «زبونة دافعة» (money_all) بإجمالي المدفوع؛ تحدّثين الإجمالي لاحقاً بتسجيل النوع نفسه.
            $this->conversion($c, ConversionType::PaidCustomer, $value);
        }

        return $conv;
    }
}
