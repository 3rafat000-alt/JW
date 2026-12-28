<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // حارس إعلانات واتساب: حالة التشغيل الحالية (صف واحد بمفتاح ثابت).
        Schema::create('ads_guard_states', function (Blueprint $t) {
            $t->id();
            $t->string('key', 32)->unique()->default('default');
            $t->timestamp('disconnected_since')->nullable();
            $t->timestamp('last_run_at')->nullable();
            $t->string('last_action', 64)->nullable();
            $t->timestamp('last_action_at')->nullable();
            $t->string('last_error', 500)->nullable();
            $t->timestamps();
        });

        // الحملات التي أوقفها الحارس تحديداً: وحدها تُعاد عند عودة واتساب (لا نلمس ما أوقفته المالكة بنفسها).
        Schema::create('ads_guard_campaigns', function (Blueprint $t) {
            $t->id();
            $t->string('customer_id', 32);
            $t->string('campaign_id', 32);
            $t->string('campaign_name', 255)->nullable();
            $t->string('status', 16)->default('paused')->index(); // paused|resumed|failed
            $t->timestamp('paused_at')->nullable();
            $t->timestamp('resumed_at')->nullable();
            $t->string('last_error', 500)->nullable();
            $t->timestamps();
            $t->unique(['customer_id', 'campaign_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ads_guard_campaigns');
        Schema::dropIfExists('ads_guard_states');
    }
};
