<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

// اسم المسار الذي يطلبه وسيط المصادقة عند طلب غير JSON: 401 نظيف بدل 500.
Route::get('/login', fn () => response()->json(['message' => 'Unauthenticated.'], 401))->name('login');
