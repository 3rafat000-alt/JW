<?php

return [
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:3000'),
    'gtm_id' => env('GTM_ID'),
    'timezone_offset' => env('ADS_TIMEZONE_OFFSET', '+0300'),

    'openrouter' => [
        'key' => env('OPENROUTER_API_KEY'),
        'base_url' => env('OPENROUTER_BASE_URL', 'https://openrouter.ai/api/v1'),
        'default_model' => env('OPENROUTER_MODEL', 'anthropic/claude-haiku-4.5'),
        'timeout' => (int) env('OPENROUTER_TIMEOUT', 45),
        // نماذج بديلة مفصولة بفواصل تُجرَّب إذا فشل الأساسي أو أعاد رداً فارغاً.
        // كلها مدفوعة من أنثروبك: لا رجوع إلى نموذج مجاني بعد الآن.
        'paid' => (bool) env('OPENROUTER_PAID', true),
        'fallback_models' => array_values(array_filter(array_map('trim', explode(',', (string) env('OPENROUTER_FALLBACK_MODELS', 'anthropic/claude-haiku-5.5,anthropic/claude-sonnet-4.5'))))),
        // low|medium|high أو فارغ لتعطيل: يقلّل استهلاك رموز «التفكير» قبل الرد.
        'reasoning_effort' => env('OPENROUTER_REASONING_EFFORT', 'low'),
    ],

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

    'push' => [
        'public_key' => env('VAPID_PUBLIC_KEY'),
        'private_key' => env('VAPID_PRIVATE_KEY'),
        'subject' => env('VAPID_SUBJECT', 'https://jw.zanjour.com'),
    ],

    'rag' => ['top_k' => 4, 'chunk_chars' => 700],
];
