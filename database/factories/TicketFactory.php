<?php

namespace Database\Factories;

use App\Models\Ticket;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Ticket> */
class TicketFactory extends Factory
{
    public function definition(): array
    {
        return [
            'customer_id' => User::factory(),
            'subject' => 'Order problem: ' . fake()->words(3, true),
            'description' => fake()->sentence(14),
            'category' => fake()->randomElement(Ticket::CATEGORIES),
            'priority' => 'normal',
            'status' => Ticket::STATUS_OPEN,
        ];
    }
}
