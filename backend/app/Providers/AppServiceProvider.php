<?php

namespace App\Providers;

use App\Infrastructure\Push\PushGateway;
use App\Infrastructure\Push\WebPushGateway;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\ServiceProvider;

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
    }
}
