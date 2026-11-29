<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // منذ متى تنتظر آخر رسالة من الزبونة ردّاً من المالكة، ومتى نُبّهت عليها (تنبيه واحد لكل انتظار).
        Schema::table('conversations', function (Blueprint $t) {
            $t->timestamp('unanswered_since')->nullable();
            $t->timestamp('unanswered_alerted_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('conversations', function (Blueprint $t) {
            $t->dropColumn(['unanswered_since', 'unanswered_alerted_at']);
        });
    }
};
