<?php

namespace Database\Seeders;

use App\Domain\Assistant\Models\AssistantSetting;
use App\Domain\Identity\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => env('ADMIN_EMAIL', 'admin@jw.local')],
            ['name' => 'المالكة', 'password' => Hash::make(env('ADMIN_PASSWORD', 'change-me-now'))],
        );
        AssistantSetting::current();
        $this->call(StarterKnowledgeSeeder::class);
    }
}
