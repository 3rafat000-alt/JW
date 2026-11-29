<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // تقرير الوكيل اليومي (ملخص أداء الحملة + استنتاجات).
        Schema::create('ads_reports', function (Blueprint $t) {
            $t->id();
            $t->date('report_date')->unique();
            $t->json('summary')->nullable();   // أرقام (صرف، نقرات، تحويلات...) لفترتين + شرائح
            $t->json('insights')->nullable();  // استنتاجات نصية عن الجمهور والأجهزة والأوقات
            $t->timestamps();
        });

        // اقتراحات الوكيل: لا ينفَّذ شيء على حساب Google Ads قبل قبول المالكة.
        Schema::create('ads_proposals', function (Blueprint $t) {
            $t->id();
            $t->string('key', 64)->unique();        // بصمة ثابتة تمنع تكرار الاقتراح نفسه
            $t->string('kind', 24)->index();         // negative | promotion | pause_keyword | budget | advice
            $t->string('title', 200);
            $t->json('detail');                      // ما يلزم للتنفيذ + الدليل
            $t->string('status', 12)->default('pending')->index(); // pending|accepted|rejected|applied|failed
            $t->timestamp('decided_at')->nullable();
            $t->timestamp('applied_at')->nullable();
            $t->string('error', 400)->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ads_proposals');
        Schema::dropIfExists('ads_reports');
    }
};
