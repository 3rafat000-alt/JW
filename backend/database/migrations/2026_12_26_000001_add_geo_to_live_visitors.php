<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('live_visitors', function (Blueprint $table) {
            // إحداثيات تقريبية سمحت بها الزائرة طوعاً من المتصفح (لا IP ولا مصدر آخر).
            $table->decimal('geo_lat', 10, 6)->nullable();
            $table->decimal('geo_lng', 10, 6)->nullable();
            $table->unsignedInteger('geo_accuracy')->nullable();
            $table->timestamp('geo_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('live_visitors', function (Blueprint $table) {
            $table->dropColumn(['geo_lat', 'geo_lng', 'geo_accuracy', 'geo_at']);
        });
    }
};
