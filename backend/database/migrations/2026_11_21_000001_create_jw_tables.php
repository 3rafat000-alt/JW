<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assistant_settings', function (Blueprint $t) {
            $t->id();
            $t->string('name')->default('مساعدة جواهر');
            $t->text('persona_prompt')->nullable();
            $t->string('tone')->default('دافئة، هادئة، محترمة، بجمل قصيرة وواضحة');
            $t->text('greeting')->nullable();
            $t->text('disclosure')->nullable();
            $t->json('rules')->nullable();
            $t->text('forbidden_topics')->nullable();
            $t->string('model')->default('openrouter/free');
            $t->decimal('temperature', 3, 2)->default(0.6);
            $t->unsignedSmallInteger('max_reply_chars')->default(600);
            $t->unsignedSmallInteger('handoff_after_messages')->default(4);
            $t->boolean('auto_reply_enabled')->default(true);
            $t->string('whatsapp_number')->nullable();
            $t->text('whatsapp_prefill')->nullable();
            $t->timestamps();
        });

        Schema::create('knowledge_documents', function (Blueprint $t) {
            $t->id();
            $t->string('title');
            $t->string('category')->default('faq');
            $t->longText('content');
            $t->boolean('is_active')->default(true);
            $t->timestamps();
        });

        Schema::create('knowledge_chunks', function (Blueprint $t) {
            $t->id();
            $t->foreignId('knowledge_document_id')->constrained()->cascadeOnDelete();
            $t->unsignedSmallInteger('position')->default(0);
            $t->text('content');
            $t->text('normalized');
            $t->unsignedSmallInteger('token_count')->default(0);
            $t->timestamps();
        });

        Schema::create('conversations', function (Blueprint $t) {
            $t->id();
            $t->string('channel', 16)->index();
            $t->uuid('session_token')->nullable()->unique();
            $t->string('ref_code', 16)->unique();
            $t->string('status', 16)->default('open')->index();
            $t->string('lead_stage', 16)->default('new')->index();
            $t->string('contact_name')->nullable();
            $t->string('contact_phone', 32)->nullable()->index();
            $t->boolean('human_controlled')->default(false);
            $t->text('notes')->nullable();
            $t->unsignedInteger('unread')->default(0);
            $t->json('attribution')->nullable();
            $t->timestamp('last_message_at')->nullable()->index();
            $t->timestamps();
        });

        Schema::create('messages', function (Blueprint $t) {
            $t->id();
            $t->foreignId('conversation_id')->constrained()->cascadeOnDelete();
            $t->string('role', 16);
            $t->text('content');
            $t->string('external_id')->nullable()->unique();
            $t->timestamp('created_at')->useCurrent()->index();
        });

        Schema::create('tracking_events', function (Blueprint $t) {
            $t->id();
            $t->foreignId('conversation_id')->nullable()->constrained()->nullOnDelete();
            $t->uuid('session_token')->nullable()->index();
            $t->string('event', 48)->index();
            $t->json('params')->nullable();
            $t->json('attribution')->nullable();
            $t->timestamp('created_at')->useCurrent()->index();
        });

        Schema::create('conversions', function (Blueprint $t) {
            $t->id();
            $t->foreignId('conversation_id')->constrained()->cascadeOnDelete();
            $t->string('type', 32)->index();
            $t->string('gclid')->nullable();
            $t->string('wbraid')->nullable();
            $t->string('gbraid')->nullable();
            $t->decimal('value', 10, 2)->nullable();
            $t->string('currency', 3)->default('USD');
            $t->timestamp('occurred_at');
            $t->timestamp('uploaded_at')->nullable();
            $t->timestamps();
            $t->unique(['conversation_id', 'type']);
        });
    }

    public function down(): void
    {
        foreach (['conversions', 'tracking_events', 'messages', 'conversations', 'knowledge_chunks', 'knowledge_documents', 'assistant_settings'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
