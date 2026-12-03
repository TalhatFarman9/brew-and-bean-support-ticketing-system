<?php

namespace Tests\Feature;

use App\Models\Ticket;
use App\Models\User;
use Database\Seeders\SlaRuleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AnalyticsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SlaRuleSeeder::class);
    }

    public function test_guests_and_customers_cannot_see_analytics(): void
    {
        $this->getJson('/api/analytics/summary')->assertStatus(401);

        Sanctum::actingAs(User::factory()->create());
        $this->getJson('/api/analytics/summary')->assertStatus(403);
    }

    public function test_summary_counts_tickets_priorities_and_resolution_time(): void
    {
        Ticket::factory()->create(['priority' => 'high']);
        Ticket::factory()->create(['priority' => 'normal', 'status' => 'in_progress']);
        Ticket::factory()->create([
            'priority' => 'normal',
            'status' => 'resolved',
            'created_at' => now()->subHours(10),
            'resolved_at' => now()->subHours(4), // took 6 hours
        ]);

        Sanctum::actingAs(User::factory()->admin()->create());

        $response = $this->getJson('/api/analytics/summary?days=14')
            ->assertOk()
            ->assertJsonPath('data.range_days', 14)
            ->assertJsonPath('data.total', 3)
            ->assertJsonPath('data.active', 2)
            ->assertJsonPath('data.resolved', 1)
            ->assertJsonPath('data.by_priority.high', 1)
            ->assertJsonPath('data.by_priority.normal', 2)
            ->assertJsonPath('data.by_priority.urgent', 0)
            ->assertJsonPath('data.by_status.resolved', 1)
            ->assertJsonCount(14, 'data.volume');

        $this->assertEquals(6.0, $response->json('data.avg_resolution_hours'));
    }

    public function test_average_resolution_time_is_null_when_nothing_is_resolved(): void
    {
        Ticket::factory()->create();
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/analytics/summary')
            ->assertOk()
            ->assertJsonPath('data.avg_resolution_hours', null)
            ->assertJsonCount(30, 'data.volume');
    }

    public function test_overdue_tickets_are_counted(): void
    {
        Ticket::factory()->create(['priority' => 'high', 'created_at' => now()->subDays(3)]);
        Ticket::factory()->create(['priority' => 'normal']);

        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/analytics/summary')->assertOk()->assertJsonPath('data.overdue', 1);
    }

    public function test_tickets_older_than_the_range_are_ignored(): void
    {
        Ticket::factory()->create(['created_at' => now()->subDays(40)]);
        Ticket::factory()->create();

        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/analytics/summary?days=7')->assertOk()->assertJsonPath('data.total', 1);
    }

    public function test_agents_only_see_their_own_and_unassigned_tickets(): void
    {
        $agent = User::factory()->agent()->create();
        $other = User::factory()->agent()->create();

        Ticket::factory()->create();                                         // unassigned
        Ticket::factory()->create(['assigned_agent_id' => $agent->id]);
        Ticket::factory()->create(['assigned_agent_id' => $other->id]);      // someone else's

        Sanctum::actingAs($agent);

        $this->getJson('/api/analytics/summary')->assertOk()->assertJsonPath('data.total', 2);
    }

    public function test_days_must_be_one_of_the_allowed_ranges(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/analytics/summary?days=5')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['days']);
    }
}
