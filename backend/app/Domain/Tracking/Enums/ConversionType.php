<?php

namespace App\Domain\Tracking\Enums;

enum ConversionType: string
{
    case ChatStarted = 'chat_started';
    case QualifiedLead = 'qualified_lead';
    case BookingRequested = 'booking_requested';
    case WhatsappClick = 'whatsapp_click';
    case WhatsappConversation = 'whatsapp_conversation';
    case Booked = 'booked';
    case PaidCustomer = 'paid_customer';

    /** اسم الإجراء كما يُعرّف داخل Google Ads. */
    public function googleName(): string
    {
        return match ($this) {
            self::ChatStarted => 'chat_started',
            self::QualifiedLead => 'qualified_lead',
            self::BookingRequested => 'booking_request',
            self::WhatsappClick => 'send_whatsapp',
            self::WhatsappConversation => 'accept_whatsapp',
            self::Booked => 'one_payment',
            self::PaidCustomer => 'money_all',
        };
    }
}
