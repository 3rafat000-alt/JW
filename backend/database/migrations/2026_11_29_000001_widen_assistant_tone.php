<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The API accepts a tone of up to 300 characters. SQLite ignores column lengths; PostgreSQL enforces them.
 * Nothing to do on SQLite (and its table is not rebuilt).
 */
return new class extends Migration
{
    public function up(): void
    {
        if (Schema::getConnection()->getDriverName() === 'sqlite') {
            return;
        }
        Schema::table('assistant_settings', function (Blueprint $t) {
            $t->string('tone', 300)->default('دافئة، هادئة، محترمة، بجمل قصيرة وواضحة')->change();
        });
    }

    public function down(): void {}
};
