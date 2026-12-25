<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** إشعارات زائرات الموقع: الاشتراك يُربط بمحادثتها (صفوف المالكة تبقى بلا محادثة). */
    public function up(): void
    {
        Schema::table('push_subscriptions', function (Blueprint $t) {
            $t->foreignId('conversation_id')->nullable()->constrained()->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('push_subscriptions', function (Blueprint $t) {
            $t->dropConstrainedForeignId('conversation_id');
        });
    }
};
