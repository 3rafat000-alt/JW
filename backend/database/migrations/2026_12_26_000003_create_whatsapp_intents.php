<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // «نية واتساب»: تُسجَّل لحظة نقر زر واتساب، ثم تُطابَق بأول رسالة واردة من رقم جديد
        // خلال نافذة زمنية قصيرة — بلا أي نص إضافي في رسالة الزائرة.
        Schema::create('whatsapp_intents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conversation_id')->nullable()->constrained()->nullOnDelete();
            $table->string('session_token', 36)->nullable()->index();
            $table->string('visitor_id', 36)->nullable()->index();
            $table->decimal('geo_lat', 10, 6)->nullable();
            $table->decimal('geo_lng', 10, 6)->nullable();
            $table->unsignedInteger('geo_accuracy')->nullable();
            $table->string('page_path', 200)->nullable();
            $table->timestamp('claimed_at')->nullable()->index();
            $table->timestamp('created_at')->nullable()->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('whatsapp_intents');
    }
};
