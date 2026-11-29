<?php

namespace App\Domain\Conversation\Enums;

enum LeadStage: string
{
    case New = 'new';
    case Engaged = 'engaged';
    case Qualified = 'qualified';
    case HandedOff = 'handed_off';
    case Booked = 'booked';
    case Closed = 'closed';
    case Lost = 'lost';

    /** ترتيب التقدّم: لا نُرجع المرحلة للخلف تلقائياً. */
    public function rank(): int
    {
        return array_search($this, self::cases(), true);
    }
}
