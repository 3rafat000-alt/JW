<?php

namespace Database\Seeders;

use App\Domain\Assistant\Models\AssistantSetting;
use App\Domain\Identity\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Create only: re-seeding must never reset the owner's password. No default password.
        $password = (string) env('ADMIN_PASSWORD');
        User::firstOrCreate(
            ['email' => env('ADMIN_EMAIL', 'admin@jw.local')],
            ['name' => 'المالكة', 'password' => Hash::make(in_array($password, ['', 'change-me-now'], true) ? Str::random(40) : $password)],
        );
        AssistantSetting::current();
        $this->call(StarterKnowledgeSeeder::class);
    }
}
