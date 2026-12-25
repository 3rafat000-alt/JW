<?php

namespace App\Providers;

use App\Infrastructure\Push\PushGateway;
use App\Infrastructure\Push\WebPushGateway;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use RuntimeException;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(PushGateway::class, WebPushGateway::class);
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // The public JSON contract is un-enveloped: resources return bare objects/arrays.
        JsonResource::withoutWrapping();

        // PostgreSQL raises an error for a non-numeric or oversized id where SQLite finds nothing: answer 404.
        foreach (['conversation', 'proposal', 'log', 'knowledge'] as $id) {
            Route::pattern($id, '[0-9]{1,18}');
        }

        // Single switch for every HTTP call that leaves the app (AI, Google, WhatsApp bridge). Web push has its own check.
        Http::globalRequestMiddleware(function ($request) {
            if (! config('jw.outbound_enabled')) {
                throw new RuntimeException('Outbound calls are disabled (JW_OUTBOUND_ENABLED=false).');
            }

            return $request;
        });
    }
}
