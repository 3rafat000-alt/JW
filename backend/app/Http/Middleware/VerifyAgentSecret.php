<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/** يحمي واجهة وكيل الحملة (يعمل خارج الخادم): سرّ مشترك في ترويسة X-Agent-Secret. */
class VerifyAgentSecret
{
    public function handle(Request $request, Closure $next)
    {
        $secret = (string) config('jw.ads_agent.secret');
        abort_unless($secret !== '' && hash_equals($secret, (string) $request->header('X-Agent-Secret')), 403, 'غير مصرّح.');

        return $next($request);
    }
}
