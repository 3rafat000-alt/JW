<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('google_sheet_connections', function (Blueprint $t) {
            $t->id();
            $t->string('sheet_id', 120);
            $t->string('tab_name', 120)->default('الورقة1');
            $t->text('credentials'); // JSON حساب الخدمة، مشفَّر بمفتاح التطبيق
            $t->boolean('enabled')->default(true);
            $t->timestamp('last_synced_at')->nullable();
            $t->string('last_error', 500)->nullable();
            $t->timestamps();
        });

        Schema::table('conversions', function (Blueprint $t) {
            $t->timestamp('sheet_synced_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('conversions', function (Blueprint $t) {
            $t->dropColumn('sheet_synced_at');
        });
        Schema::dropIfExists('google_sheet_connections');
    }
};
