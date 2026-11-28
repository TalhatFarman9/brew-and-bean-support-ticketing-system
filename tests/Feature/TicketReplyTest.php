<?php

namespace Tests\Feature;

use App\Models\Ticket;
use App\Models\User;
use Database\Seeders\SlaRuleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TicketReplyTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SlaRuleSeeder::class);
    }

    public function test_customer_can_reply_on_their_own_ticket(): void
    {
        $customer = User::factory()->create();
        $ticket = Ticket::factory()->create(['customer_id' => $customer->id]);
        Sanctum::actingAs($customer);

        $this->postJson("/api/tickets/{$ticket->id}/replies", ['body' => 'Any update on this please?'])
            ->assertCreated()
            ->assertJsonPath('data.is_internal', false)
            ->assertJsonPath('data.author.role', 'customer');
    }

    public function test_customer_cannot_write_internal_notes(): void
    {
        $customer = User::factory()->create();
        $ticket = Ticket::factory()->create(['customer_id' => $customer->id]);
        Sanctum::actingAs($customer);

        $this->postJson("/api/tickets/{$ticket->id}/replies", ['body' => 'Sneaky note', 'is_internal' => true])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['is_internal']);
    }

    public function test_reply_body_is_required(): void
    {
        $customer = User::factory()->create();
        $ticket = Ticket::factory()->create(['customer_id' => $customer->id]);
        Sanctum::actingAs($customer);

        $this->postJson("/api/tickets/{$ticket->id}/replies", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['body']);
    }

    public function test_other_customers_cannot_reply(): void
    {
        $ticket = Ticket::factory()->create();
        Sanctum::actingAs(User::factory()->create());

        $this->postJson("/api/tickets/{$ticket->id}/replies", ['body' => 'Not my ticket'])->assertStatus(403);
    }

    public function test_internal_notes_are_hidden_from_customers_but_visible_to_staff(): void
    {
        $customer = User::factory()->create();
        $agent = User::factory()->agent()->create();
        $ticket = Ticket::factory()->create(['customer_id' => $customer->id, 'assigned_agent_id' => $agent->id]);

        Sanctum::actingAs($agent);
        $this->postJson("/api/tickets/{$ticket->id}/replies", ['body' => 'Internal: check the gateway log', 'is_internal' => true])->assertCreated();
        $this->postJson("/api/tickets/{$ticket->id}/replies", ['body' => 'We are looking into it now.'])->assertCreated();

        $this->getJson("/api/tickets/{$ticket->id}/replies")->assertOk()->assertJsonCount(2, 'data');

        Sanctum::actingAs($customer);
        $this->getJson("/api/tickets/{$ticket->id}/replies")->assertOk()->assertJsonCount(1, 'data');
        $this->getJson("/api/tickets/{$ticket->id}")->assertOk()->assertJsonCount(1, 'data.replies');
    }

    public function test_first_public_staff_reply_sets_first_response_and_moves_ticket_forward(): void
    {
        $agent = User::factory()->agent()->create();
        $ticket = Ticket::factory()->create(); // open + unassigned
        Sanctum::actingAs($agent);

        // an internal note must NOT count as first response
        $this->postJson("/api/tickets/{$ticket->id}/replies", ['body' => 'Internal only', 'is_internal' => true])->assertCreated();
        $this->assertNull($ticket->fresh()->first_responded_at);

        $this->postJson("/api/tickets/{$ticket->id}/replies", ['body' => 'Hello, we are on it.'])->assertCreated();

        $fresh = $ticket->fresh();
        $this->assertNotNull($fresh->first_responded_at);
        $this->assertSame('in_progress', $fresh->status);
        $this->assertSame($agent->id, (int) $fresh->assigned_agent_id);
    }

    public function test_customer_reply_reopens_a_waiting_ticket(): void
    {
        $customer = User::factory()->create();
        $ticket = Ticket::factory()->create(['customer_id' => $customer->id, 'status' => 'waiting_on_customer']);
        Sanctum::actingAs($customer);

        $this->postJson("/api/tickets/{$ticket->id}/replies", ['body' => 'Here is the information you asked for.'])->assertCreated();

        $this->assertSame('open', $ticket->fresh()->status);
    }

    public function test_cannot_reply_to_a_closed_ticket(): void
    {
        $customer = User::factory()->create();
        $ticket = Ticket::factory()->create(['customer_id' => $customer->id, 'status' => 'closed']);
        Sanctum::actingAs($customer);

        $this->postJson("/api/tickets/{$ticket->id}/replies", ['body' => 'One more thing...'])->assertStatus(403);
    }
}
