<?php

namespace App\Domain\Conversation\Enums;

enum Channel: string
{
    case Web = 'web';
    case Whatsapp = 'whatsapp';
}
