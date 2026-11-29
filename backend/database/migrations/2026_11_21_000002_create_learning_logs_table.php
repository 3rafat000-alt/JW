<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('learning_logs', function (Blueprint $t) {
            $t->id();
            $t->date('run_date')->unique();
            $t->unsignedInteger('conversations_analyzed')->default(0);
            $t->unsignedInteger('messages_analyzed')->default(0);
            $t->text('summary')->nullable();
            $t->json('applied_rules')->nullable();
            $t->json('suggested_knowledge')->nullable();
            $t->string('status', 16)->default('applied'); // applied | skipped | failed
            $t->string('error', 500)->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('learning_logs');
    }
};
