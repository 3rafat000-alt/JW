<?php

return [
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:3000'),
    'gtm_id' => env('GTM_ID'),
    'timezone_offset' => env('ADS_TIMEZONE_OFFSET', '+0300'),

    /*
     * مزوّد النموذج (OpenAI-compatible). الافتراضي: SubQ — https://api.subq.ai/v1
     * المفاتيح: SUBQ_API_KEY (أو LLM_API_KEY)، والنموذج يمكن تغييره من لوحة الإدارة (المساعد).
     */
    'llm' => [
        'provider' => env('LLM_PROVIDER', 'subq'),
        'key' => env('SUBQ_API_KEY', env('LLM_API_KEY')),
        'base_url' => env('LLM_BASE_URL', 'https://api.subq.ai/v1'),
        'default_model' => env('LLM_MODEL', 'subq-savant-latest'),
        'timeout' => (int) env('LLM_TIMEOUT', 90),
        // نماذج بديلة مفصولة بفواصل تُجرَّب إذا فشل الأساسي أو أعاد رداً فارغاً.
        'fallback_models' => array_values(array_filter(array_map('trim', explode(',', (string) env('LLM_FALLBACK_MODELS', ''))))),
        // low|high|max أو فارغ لترك الافتراضي لدى المزوّد (SubQ: low للردود القصيرة).
        'reasoning_effort' => env('LLM_REASONING_EFFORT', 'low'),
        // SubQ Savant يثبّت temperature على 1؛ أرسلها فقط عند استخدام مزوّد يحتاجها.
        'send_temperature' => filter_var(env('LLM_SEND_TEMPERATURE', false), FILTER_VALIDATE_BOOL),
        // سقف رموز الإخراج الأدنى لنماذج الاستدلال (يشمل رموز التفكير).
        'max_tokens_floor' => (int) env('LLM_MAX_TOKENS_FLOOR', 16000),
    ],

    /*
     * Hard daily ceiling on requests to the paid AI (auto reply, learning, playground: all of them).
     * 0 = off, which is the default: no AI request leaves the app until a number is set.
     */
    'ai' => ['daily_call_cap' => (int) env('JW_AI_DAILY_CALL_CAP', 0)],

    'bridge' => [
        'url' => env('WHATSAPP_BRIDGE_URL', 'http://127.0.0.1:3101'),
        // empty = the webhook rejects everything
        'secret' => env('WHATSAPP_BRIDGE_SECRET', ''),
    ],

    /*
     * AI auto-reply to incoming WhatsApp messages. It calls a paid model with no hard spending cap,
     * so it is OFF unless explicitly enabled. Messages are still received and stored.
     */
    'whatsapp' => ['auto_reply' => filter_var(env('WHATSAPP_AUTO_REPLY', false), FILTER_VALIDATE_BOOL)],

    /*
     * Interactive API docs (OpenAPI 3.1): UI at /docs, spec at /docs/openapi.json.
     * Default: enabled everywhere except production. Set DOCS_ENABLED=true to
     * expose them in production (or false to hide them elsewhere).
     */
    'docs' => [
        'enabled' => filter_var(env('DOCS_ENABLED', env('APP_ENV', 'production') !== 'production'), FILTER_VALIDATE_BOOL),
        'server_url' => env('DOCS_SERVER_URL', 'https://jw.zanjour.com/api'),
    ],

    'ads_agent' => ['secret' => env('ADS_AGENT_SECRET')],

    /*
     * حارس إعلانات واتساب: عند انقطاع واتساب المستمر (بعد grace_seconds) يُوقف
     * حملات Google Ads المفعّلة عبر REST API، وعند العودة يستأنف ما أوقفه فقط.
     * بلا بيانات OAuth يبقى في حالة "unconfigured" ويعرض الناقص في لوحة الإدارة.
     */
    'ads_guard' => [
        'enabled' => filter_var(env('GOOGLE_ADS_GUARD_ENABLED', true), FILTER_VALIDATE_BOOL),
        'grace_seconds' => (int) env('GOOGLE_ADS_GUARD_GRACE_SECONDS', 60),
        'api_version' => env('GOOGLE_ADS_API_VERSION', 'v26'),
        'customer_id' => env('GOOGLE_ADS_CUSTOMER_ID'),
        'login_customer_id' => env('GOOGLE_ADS_LOGIN_CUSTOMER_ID'),
        'developer_token' => env('GOOGLE_ADS_DEVELOPER_TOKEN'),
        'client_id' => env('GOOGLE_ADS_CLIENT_ID'),
        'client_secret' => env('GOOGLE_ADS_CLIENT_SECRET'),
        'refresh_token' => env('GOOGLE_ADS_REFRESH_TOKEN'),
        'access_token' => env('GOOGLE_ADS_ACCESS_TOKEN'),
    ],

    'push' => [
        'public_key' => env('VAPID_PUBLIC_KEY'),
        'private_key' => env('VAPID_PRIVATE_KEY'),
        'subject' => env('VAPID_SUBJECT', 'https://jw.zanjour.com'),
    ],

    /*
     * هوية الصوت للوكيلة (استنساخ صوت صاحبة الصوت بعد موافقتها الصريحة).
     * لا يعمل إلا بعد ضبط VOICE_API_KEY و VOICE_ID واعتماد العيّنات بشرياً من لوحة الإدارة.
     */
    'voice' => [
        'provider' => env('VOICE_PROVIDER', 'elevenlabs'),
        'key' => env('VOICE_API_KEY'),
        'voice_id' => env('VOICE_ID'),
        'model' => env('VOICE_MODEL', 'eleven_multilingual_v2'),
    ],

    /*
     * Both default to on (local development as before). The production image turns both off, so a trial
     * server runs nothing on a schedule and sends nothing until the cutover sets them to true.
     */
    'scheduler_enabled' => filter_var(env('JW_SCHEDULER_ENABLED', true), FILTER_VALIDATE_BOOL),
    // false: no WhatsApp, web push, Google Sheets or paid AI calls leave the app
    'outbound_enabled' => filter_var(env('JW_OUTBOUND_ENABLED', true), FILTER_VALIDATE_BOOL),

    'rag' => ['top_k' => 4, 'chunk_chars' => 700],
];
