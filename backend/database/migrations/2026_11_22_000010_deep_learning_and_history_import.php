<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // التدريب العميق (يقرأ كل المحادثات) يعيش بجانب التدريب اليومي في الجدول نفسه، فيصير المفتاح الفريد (التاريخ، النوع).
        Schema::table('learning_logs', function (Blueprint $t) {
            $t->dropUnique(['run_date']);
            $t->string('kind', 12)->default('daily');
            $t->string('progress', 160)->nullable();
            $t->unsignedBigInteger('cursor_id')->nullable(); // آخر محادثة قُرئت؛ يتابع منها التدريب التالي إن بقي تاريخ أقدم
            $t->unique(['run_date', 'kind']);
        });

        // محادثات واتساب القديمة المستوردة من تاريخ الهاتف (لا ردود ولا تنبيهات ولا تحويلات).
        Schema::table('conversations', function (Blueprint $t) {
            $t->timestamp('imported_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('conversations', function (Blueprint $t) {
            $t->dropColumn('imported_at');
        });
        Schema::table('learning_logs', function (Blueprint $t) {
            $t->dropUnique(['run_date', 'kind']);
            $t->dropColumn(['kind', 'progress', 'cursor_id']);
            $t->unique('run_date');
        });
    }
};
