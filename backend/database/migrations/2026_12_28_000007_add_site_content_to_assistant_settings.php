<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // محتوى الموقع القابل للتحرير من لوحة الإدارة (CMS): شجرة نصوص مطابقة لمحتوى الواجهة.
        Schema::table('assistant_settings', function (Blueprint $table) {
            $table->jsonb('site_content')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('assistant_settings', function (Blueprint $table) {
            $table->dropColumn('site_content');
        });
    }
};
