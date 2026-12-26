<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('assistant_settings', function (Blueprint $table) {
            $table->boolean('voice_enabled')->default(false);
            $table->string('voice_provider', 32)->nullable();
            $table->string('voice_id', 120)->nullable();
            $table->timestamp('voice_consent_at')->nullable();
            $table->string('voice_consent_by', 120)->nullable();
            $table->timestamp('voice_revoked_at')->nullable();
            $table->string('voice_status', 32)->default('not_configured');
        });

        // تسجيلات صاحبة الصوت (تُخزَّن خاصة خارج الويب العام).
        Schema::create('voice_recordings', function (Blueprint $table) {
            $table->id();
            $table->string('filename');
            $table->string('original_name')->nullable();
            $table->string('mime', 64)->nullable();
            $table->unsignedBigInteger('size')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('voice_recordings');
        Schema::table('assistant_settings', function (Blueprint $table) {
            $table->dropColumn(['voice_enabled', 'voice_provider', 'voice_id', 'voice_consent_at', 'voice_consent_by', 'voice_revoked_at', 'voice_status']);
        });
    }
};
