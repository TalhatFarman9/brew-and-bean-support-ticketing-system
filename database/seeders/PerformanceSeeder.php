<?php

namespace Database\Seeders;

use App\Models\SlaRule;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Database\Seeder;

class PerformanceSeeder extends Seeder
{
    public function run(): void
    {
        if (SlaRule::count() === 0) {
            $this->call(SlaRuleSeeder::class);
        }

        $customers = User::factory()->count(50)->create();
        $agents = User::factory()->count(5)->create(['role' => User::ROLE_AGENT]);

        for ($i = 0; $i < 1000; $i++) {
            $status = fake()->randomElement(Ticket::STATUSES);
            $created = now()->subMinutes(fake()->numberBetween(60, 60 * 24 * 30));
            $done = in_array($status, [Ticket::STATUS_RESOLVED, Ticket::STATUS_CLOSED], true);

            Ticket::factory()->create([
                'customer_id' => $customers->random()->id,
                'assigned_agent_id' => fake()->boolean(70) ? $agents->random()->id : null,
                'priority' => fake()->randomElement(Ticket::PRIORITIES),
                'status' => $status,
                'created_at' => $created,
                'resolved_at' => $done ? $created->copy()->addHours(fake()->numberBetween(1, 72)) : null,
            ]);
        }
    }
}