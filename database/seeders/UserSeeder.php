<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        // Development accounts only. All use the password "password".
        $accounts = [
            ['Admin Manager', 'admin@brewbean.test', User::ROLE_ADMIN],
            ['Sana Malik', 'sana.agent@brewbean.test', User::ROLE_AGENT],
            ['Bilal Ahmed', 'bilal.agent@brewbean.test', User::ROLE_AGENT],
            ['Ayesha Khan', 'ayesha@example.com', User::ROLE_CUSTOMER],
            ['Hamza Raza', 'hamza@example.com', User::ROLE_CUSTOMER],
            ['Maryam Siddiqui', 'maryam@example.com', User::ROLE_CUSTOMER],
            ['Usman Tariq', 'usman@example.com', User::ROLE_CUSTOMER],
            ['Zara Noor', 'zara@example.com', User::ROLE_CUSTOMER],
        ];

        $defaultPassword = env('SEED_PASSWORD', 'password');
        $adminPassword = env('SEED_ADMIN_PASSWORD', $defaultPassword);

        foreach ($accounts as [$name, $email, $role]) {
            $user = User::firstOrNew(['email' => $email]);
            $password = $role === User::ROLE_ADMIN ? $adminPassword : $defaultPassword;
            $user->fill(['name' => $name, 'password' => $password]);
            $user->role = $role;
            $user->email_verified_at = now();
            $user->save();
        }
    }
}
