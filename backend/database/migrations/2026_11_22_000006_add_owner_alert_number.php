<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('assistant_settings', function (Blueprint $t) {
            $t->string('owner_alert_number', 32)->nullable(); // رقم واتساب المالكة لتنبيهاتها
        });
    }

    public function down(): void
    {
        Schema::table('assistant_settings', function (Blueprint $t) {
            $t->dropColumn('owner_alert_number');
        });
    }
};
