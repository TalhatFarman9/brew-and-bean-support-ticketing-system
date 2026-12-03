<?php

namespace Tests\Feature;

use App\Models\Ticket;
use App\Models\User;
use Database\Seeders\SlaRuleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** Inbox filters used by the agent dashboard. */
class TicketFilterTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SlaRuleSeeder::class);
        Sanctum::actingAs(User::factory()->admin()->create());
    }

    public function test_status_active_hides_resolved_and_closed_tickets(): void
    {
        foreach (['open', 'in_progress', 'waiting_on_customer', 'resolved', 'closed'] as $status) {
            Ticket::factory()->create(['status' => $status]);
        }

        $this->getJson('/api/tickets?status=active')->assertOk()->assertJsonCount(3, 'data');
    }

    public function test_priority_filter(): void
    {
        Ticket::factory()->create(['priority' => 'urgent']);
        Ticket::factory()->create(['priority' => 'low']);

        $this->getJson('/api/tickets?priority=urgent')->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_date_range_filter(): void
    {
        Ticket::factory()->create(['created_at' => now()->subDays(10)]);
        Ticket::factory()->create(['created_at' => now()->subDays(3)]);
        Ticket::factory()->create();

        $fiveDaysAgo = now()->subDays(5)->format('Y-m-d');

        $this->getJson("/api/tickets?created_from={$fiveDaysAgo}")->assertOk()->assertJsonCount(2, 'data');
        $this->getJson("/api/tickets?created_to={$fiveDaysAgo}")->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_date_range_must_be_valid(): void
    {
        $this->getJson('/api/tickets?created_from=2026-12-10&created_to=2026-12-01')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['created_to']);

        $this->getJson('/api/tickets?created_from=not-a-date')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['created_from']);
    }

    public function test_overdue_filter_only_returns_active_tickets_past_their_sla(): void
    {
        // high priority: first reply was due 2 hours after creation, nobody answered -> overdue
        $overdue = Ticket::factory()->create(['priority' => 'high', 'created_at' => now()->subDays(3)]);
        // brand new ticket -> still inside its SLA
        Ticket::factory()->create(['priority' => 'normal']);
        // old but already resolved -> not overdue
        Ticket::factory()->create([
            'priority' => 'high',
            'status' => 'resolved',
            'created_at' => now()->subDays(5),
            'resolved_at' => now()->subDays(4),
        ]);

        $this->getJson('/api/tickets?overdue=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $overdue->id);
    }
}
