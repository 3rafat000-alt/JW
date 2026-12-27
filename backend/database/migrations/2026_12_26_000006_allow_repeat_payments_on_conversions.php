<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // كل دفعة (booked/one_payment) صف مستقل لنفس المحادثة — نزيل القيد الفريد ونُبقي فهرساً للبحث.
        Schema::table('conversions', function (Blueprint $table) {
            $table->dropUnique(['conversation_id', 'type']);
            $table->index(['conversation_id', 'type']);
        });
    }

    public function down(): void
    {
        Schema::table('conversions', function (Blueprint $table) {
            $table->dropIndex(['conversation_id', 'type']);
            $table->unique(['conversation_id', 'type']);
        });
    }
};
