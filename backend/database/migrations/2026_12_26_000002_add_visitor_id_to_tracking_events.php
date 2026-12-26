<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tracking_events', function (Blueprint $table) {
            // معرّف جلسة المتصفح العشوائي (نفس visitor_id في live_visitors) لبناء مسار حركة كل زائر.
            $table->string('visitor_id', 36)->nullable()->index();
        });
    }

    public function down(): void
    {
        Schema::table('tracking_events', function (Blueprint $table) {
            $table->dropColumn('visitor_id');
        });
    }
};
