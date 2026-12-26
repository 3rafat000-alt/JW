<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('conversations', function (Blueprint $table) {
            // ملف الاستقبال المنظّم (الاسم، العمر، الدولة، الموضوع، الهدف…) — JSON
            $table->json('intake')->nullable();
            // مرحلة الاستقبال الحالية (IntakeEngine::LABELS)
            $table->string('agent_stage', 32)->nullable()->index();
            // ملخص قصير لسياق المحادثة يُحقن في الموجّه لئلا يُسأل ما أُجيب عنه
            $table->text('memory_summary')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('conversations', function (Blueprint $table) {
            $table->dropColumn(['intake', 'agent_stage', 'memory_summary']);
        });
    }
};
