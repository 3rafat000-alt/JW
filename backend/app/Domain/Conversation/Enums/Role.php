<?php

namespace App\Domain\Conversation\Enums;

enum Role: string
{
    case User = 'user';
    case Assistant = 'assistant';
    case Owner = 'owner';
}
