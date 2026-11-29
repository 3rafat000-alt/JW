<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('google_sheet_connections', function (Blueprint $t) {
            $t->string('ads_sheet_id', 120)->nullable();      // ملف منفصل لـ Ads (موصى به)؛ فارغ = نفس الملف
            $t->string('ads_tab_name', 120)->default('Ads');
            $t->string('ads_currency', 3)->default('USD');    // عملة حساب Google Ads
        });
        Schema::table('conversions', function (Blueprint $t) {
            $t->timestamp('ads_synced_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('conversions', function (Blueprint $t) {
            $t->dropColumn('ads_synced_at');
        });
        Schema::table('google_sheet_connections', function (Blueprint $t) {
            $t->dropColumn(['ads_sheet_id', 'ads_tab_name', 'ads_currency']);
        });
    }
};
