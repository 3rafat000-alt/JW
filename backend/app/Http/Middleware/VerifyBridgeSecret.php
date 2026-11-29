<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class VerifyBridgeSecret
{
    public function handle(Request $request, Closure $next)
    {
        $secret = (string) config('jw.bridge.secret');
        abort_unless($secret !== '' && hash_equals($secret, (string) $request->header('X-Bridge-Secret')), 403, 'غير مصرّح.');

        return $next($request);
    }
}
