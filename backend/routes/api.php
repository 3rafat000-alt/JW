<?php

use App\Http\Controllers\Admin;
use App\Http\Controllers\Public as P;
use Illuminate\Support\Facades\Route;

Route::prefix('public')->group(function () {
    Route::get('config', P\ConfigController::class);
    Route::get('whatsapp-status', P\WhatsappStatusController::class)->middleware('throttle:60,1,wa-status');
    Route::post('chat/sessions', [P\ChatController::class, 'start'])->middleware('throttle:20,1,chat-start');
    Route::get('chat/sessions/{token}', [P\ChatController::class, 'show']);
    Route::get('chat/sessions/{token}/handoff-status', [P\ChatController::class, 'handoffStatus']);
    Route::post('chat/sessions/{token}/messages', [P\ChatController::class, 'send'])->middleware('throttle:30,1,chat-send');
    Route::post('chat/sessions/{token}/handoff', [P\ChatController::class, 'handoff'])->middleware('throttle:10,1,chat-handoff');
    Route::post('events', [P\ChatController::class, 'event'])->middleware('throttle:120,1,events');
    Route::post('whatsapp-intent', [P\WhatsappIntentController::class, 'store'])->middleware('throttle:30,1,chat-start');
    Route::post('presence', [P\PresenceController::class, 'store'])->middleware('throttle:20,1,presence');
    // إشعارات الزائرات: الاشتراك مرتبط بجلسة المحادثة حتى يصل تنبيه ردّ الشيخة بعد مغادرتها
    Route::post('push/subscribe', [P\PublicPushController::class, 'subscribe'])->middleware('throttle:30,1,push-sub');
    Route::post('push/unsubscribe', [P\PublicPushController::class, 'unsubscribe'])->middleware('throttle:30,1,push-unsub');
});

Route::prefix('ads-agent')->middleware(['agent', 'throttle:60,1,ads-agent'])->group(function () {
    Route::post('sync', [P\AdsAgentController::class, 'sync']);
    Route::get('accepted', [P\AdsAgentController::class, 'accepted']);
    Route::post('result', [P\AdsAgentController::class, 'result']);
});

Route::post('whatsapp/incoming', [P\WhatsappWebhookController::class, 'incoming'])->middleware('bridge');
Route::post('whatsapp/history', [P\WhatsappHistoryController::class, 'store'])->middleware(['bridge', 'throttle:600,1,wa-history']);

Route::prefix('admin')->group(function () {
    Route::post('login', [Admin\AuthController::class, 'login'])->middleware('throttle:8,1,admin-login');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('logout', [Admin\AuthController::class, 'logout']);
        Route::get('me', [Admin\AuthController::class, 'me']);
        Route::get('stats', Admin\StatsController::class);
        Route::get('agent', Admin\AgentController::class);
        Route::get('badges', Admin\BadgesController::class);
        Route::get('health', Admin\HealthController::class)->middleware('throttle:30,1,admin-health');
        Route::get('live', Admin\LiveController::class)->middleware('throttle:60,1,admin-live');
        Route::get('ads', [Admin\AdsController::class, 'index']);
        Route::post('ads/proposals/accept-all', [Admin\AdsController::class, 'acceptAll'])->middleware('throttle:10,1,ads-accept-all');
        Route::post('ads/proposals/{proposal}/accept', [Admin\AdsController::class, 'accept']);
        Route::post('ads/proposals/{proposal}/reject', [Admin\AdsController::class, 'reject']);
        Route::get('push/config', [Admin\PushController::class, 'config']);
        Route::post('push/subscribe', [Admin\PushController::class, 'subscribe'])->middleware('throttle:20,1,push-subscribe');
        Route::put('push/prefs', [Admin\PushController::class, 'prefs_update']);
        Route::delete('push/subscribe', [Admin\PushController::class, 'unsubscribe']);
        Route::post('push/test', [Admin\PushController::class, 'test'])->middleware('throttle:6,1,push-test');

        Route::get('assistant', [Admin\AssistantController::class, 'show']);
        Route::put('assistant', [Admin\AssistantController::class, 'update']);
        Route::post('assistant/test', [Admin\AssistantController::class, 'test'])->middleware('throttle:20,1,assistant-test');

        Route::get('learning', [Admin\LearningController::class, 'index']);
        Route::post('learning/run', [Admin\LearningController::class, 'run'])->middleware('throttle:4,1,learning-run');
        Route::post('learning/{log}/approve', [Admin\LearningController::class, 'approve']);
        Route::post('learning/{log}/reject', [Admin\LearningController::class, 'reject']);

        Route::apiResource('knowledge', Admin\KnowledgeController::class)->except('show');

        Route::get('conversations', [Admin\ConversationController::class, 'index']);
        Route::get('conversations/counts', [Admin\ConversationController::class, 'counts']);
        Route::get('conversations/{conversation}', [Admin\ConversationController::class, 'show']);
        Route::patch('conversations/{conversation}', [Admin\ConversationController::class, 'update']);
        Route::post('conversations/{conversation}/messages', [Admin\ConversationController::class, 'reply']);
        Route::post('conversations/{conversation}/takeover', [Admin\ConversationController::class, 'takeover']);
        Route::post('conversations/{conversation}/release', [Admin\ConversationController::class, 'release']);

        Route::get('conversions', [Admin\ConversionController::class, 'index']);
        Route::post('conversions', [Admin\ConversionController::class, 'store']);
        Route::get('sheets', [Admin\SheetsController::class, 'show']);
        Route::put('sheets', [Admin\SheetsController::class, 'update'])->middleware('throttle:10,1,sheets-update');
        Route::post('sheets/backfill', [Admin\SheetsController::class, 'backfill'])->middleware('throttle:6,1,sheets-backfill');
        Route::post('sheets/rebuild', [Admin\SheetsController::class, 'rebuild'])->middleware('throttle:3,1,sheets-rebuild');
        Route::delete('sheets', [Admin\SheetsController::class, 'destroy']);

        Route::get('whatsapp/status', [Admin\WhatsappController::class, 'status']);
        Route::post('whatsapp/restart', [Admin\WhatsappController::class, 'restart']);
        Route::post('whatsapp/logout', [Admin\WhatsappController::class, 'logout']);

        Route::get('voice', [Admin\VoiceController::class, 'index']);
        Route::post('voice', [Admin\VoiceController::class, 'update']);
        Route::post('voice/recordings', [Admin\VoiceController::class, 'upload']);
        Route::delete('voice/recordings/{recording}', [Admin\VoiceController::class, 'destroy']);
        Route::post('voice/revoke', [Admin\VoiceController::class, 'revoke']);
        Route::post('voice/test', [Admin\VoiceController::class, 'test'])->middleware('throttle:6,1,push-test');
    });
});
