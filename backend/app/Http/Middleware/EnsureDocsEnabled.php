<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/** API docs (/docs, /docs/openapi.json) are served only when config('jw.docs.enabled') is true. */
class EnsureDocsEnabled
{
    public function handle(Request $request, Closure $next)
    {
        abort_unless(config('jw.docs.enabled'), 404);

        return $next($request);
    }
}
