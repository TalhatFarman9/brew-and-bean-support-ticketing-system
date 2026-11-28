<?php

namespace Tests\Feature;

use App\Models\Ticket;
use Carbon\Carbon;
use Database\Seeders\SlaRuleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SlaTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SlaRuleSeeder::class);
    }

    public function test_due_dates_follow_the_rule_for_the_priority(): void
    {
        $this->travelTo(Carbon::parse('2026-11-28 10:00:00'));

        $ticket = Ticket::factory()->create(['priority' => 'urgent'])->fresh();

        $this->assertSame('2026-11-28 10:30:00', $ticket->first_response_due_at->format('Y-m-d H:i:s'));
        $this->assertSame('2026-11-28 14:00:00', $ticket->resolution_due_at->format('Y-m-d H:i:s'));
        $this->assertNotNull($ticket->sla_rule_id);
    }

    public function test_changing_priority_recalculates_due_dates_from_creation_time(): void
    {
        $this->travelTo(Carbon::parse('2026-11-28 10:00:00'));
        $ticket = Ticket::factory()->create(['priority' => 'low']);

        $this->travelTo(Carbon::parse('2026-11-28 12:00:00'));
        $ticket->update(['priority' => 'high']);

        $this->assertSame('2026-11-28 12:00:00', $ticket->fresh()->first_response_due_at->format('Y-m-d H:i:s'));
    }

    public function test_breach_flags(): void
    {
        $this->travelTo(Carbon::parse('2026-11-28 10:00:00'));
        $ticket = Ticket::factory()->create(['priority' => 'high']); // 2h first response

        $this->travelTo(Carbon::parse('2026-11-28 11:00:00'));
        $this->assertFalse($ticket->fresh()->firstResponseBreached());

        $this->travelTo(Carbon::parse('2026-11-28 13:00:00'));
        $this->assertTrue($ticket->fresh()->firstResponseBreached());

        $ticket->first_responded_at = Carbon::parse('2026-11-28 11:30:00');
        $ticket->save();
        $this->assertFalse($ticket->fresh()->firstResponseBreached());
    }

    public function test_resolved_at_is_set_and_cleared_with_status(): void
    {
        $ticket = Ticket::factory()->create();

        $ticket->update(['status' => 'resolved']);
        $this->assertNotNull($ticket->fresh()->resolved_at);

        $ticket->update(['status' => 'open']);
        $this->assertNull($ticket->fresh()->resolved_at);
    }
}
