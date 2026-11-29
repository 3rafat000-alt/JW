<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // زوار الموقع الآن: معرّف عشوائي لكل جلسة متصفح، وبلد الزيارة فقط (لا عناوين IP).
        Schema::create('live_visitors', function (Blueprint $t) {
            $t->id();
            $t->string('visitor_id', 36)->unique();
            $t->string('country', 2)->nullable();
            $t->string('path', 200)->default('/');
            $t->string('source', 60)->nullable();
            $t->boolean('is_ads')->default(false);
            $t->timestamp('first_seen_at')->index();
            $t->timestamp('last_seen_at')->index();
        });

        // أجهزة المالكة المشتركة في إشعارات الدفع (PWA).
        Schema::create('push_subscriptions', function (Blueprint $t) {
            $t->id();
            $t->string('endpoint_hash', 64)->unique();
            $t->text('endpoint');
            $t->string('p256dh', 200);
            $t->string('auth', 100);
            $t->json('prefs')->nullable();
            $t->string('user_agent', 200)->nullable();
            $t->timestamp('last_success_at')->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('push_subscriptions');
        Schema::dropIfExists('live_visitors');
    }
};
