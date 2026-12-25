<?php

namespace App\Http\Middleware;

use Illuminate\Foundation\Http\Middleware\TransformsRequest;

/** PostgreSQL text cannot hold NUL bytes (SQLite can): drop them from input instead of failing the request. */
class StripNulBytes extends TransformsRequest
{
    protected function transform($key, $value)
    {
        return is_string($value) ? str_replace("\0", '', $value) : $value;
    }
}
