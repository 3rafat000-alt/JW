<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // وسوم تضعها المالكة يدوياً: vip (غنية) | fake (غير جادة) | follow (للمتابعة)
        Schema::table('conversations', function (Blueprint $t) {
            $t->json('tags')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('conversations', function (Blueprint $t) {
            $t->dropColumn('tags');
        });
    }
};
