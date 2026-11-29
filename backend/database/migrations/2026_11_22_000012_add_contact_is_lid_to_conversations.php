<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // واتساب يخفي رقم من لا تحفظينه خلف معرّف LID (14–15 رقماً): ليس رقم هاتف، ويُراسَل عبر @lid.
        Schema::table('conversations', function (Blueprint $t) {
            $t->boolean('contact_is_lid')->default(false);
        });
    }

    public function down(): void
    {
        Schema::table('conversations', function (Blueprint $t) {
            $t->dropColumn('contact_is_lid');
        });
    }
};
