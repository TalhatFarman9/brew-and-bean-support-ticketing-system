<?php

namespace Tests\Feature;

use App\Models\Ticket;
use App\Models\User;
use Database\Seeders\SlaRuleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TicketApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SlaRuleSeeder::class);
    }

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'subject' => 'Charged twice for my subscription',
            'description' => 'I was billed twice on 3 November for the same monthly order, please refund one.',
            'category' => 'payment_billing',
            'priority' => 'high',
        ], $overrides);
    }

    // ---- create -------------------------------------------------------------

    public function test_customer_can_create_a_ticket(): void
    {
        $customer = User::factory()->create();
        Sanctum::actingAs($customer);

        $response = $this->postJson('/api/tickets', $this->payload());

        $response->assertCreated()
            ->assertHeader('Location')
            ->assertJsonPath('data.status', 'open')
            ->assertJsonPath('data.priority', 'high')
            ->assertJsonPath('data.customer.id', $customer->id)
            ->assertJsonStructure(['data' => ['id', 'reference', 'sla' => ['first_response_due_at', 'resolution_due_at']]]);

        $this->assertStringStartsWith('BB-', $response->json('data.reference'));
        $this->assertDatabaseHas('tickets', ['customer_id' => $customer->id, 'subject' => 'Charged twice for my subscription']);
    }

    public function test_create_ticket_rejects_malformed_data_with_clear_messages(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/tickets', [
            'subject' => 'Hi',
            'description' => 'too short',
            'category' => 'not-a-category',
            'priority' => 'urgent',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['subject', 'description', 'category', 'priority']);
    }

    public function test_create_ticket_requires_authentication(): void
    {
        $this->postJson('/api/tickets', $this->payload())->assertStatus(401);
    }

    public function test_customer_cannot_set_customer_id_or_status_on_create(): void
    {
        $customer = User::factory()->create();
        $other = User::factory()->create();
        Sanctum::actingAs($customer);

        $this->postJson('/api/tickets', $this->payload(['customer_id' => $other->id, 'status' => 'closed']))
            ->assertCreated()
            ->assertJsonPath('data.status', 'open')
            ->assertJsonPath('data.customer.id', $customer->id);
    }

    // ---- list / scoping -----------------------------------------------------

    public function test_ticket_list_is_scoped_by_role(): void
    {
        $c1 = User::factory()->create();
        $c2 = User::factory()->create();
        $agent = User::factory()->agent()->create();
        $otherAgent = User::factory()->agent()->create();
        $admin = User::factory()->admin()->create();

        Ticket::factory()->create(['customer_id' => $c1->id]);                                             // unassigned
        Ticket::factory()->create(['customer_id' => $c2->id, 'assigned_agent_id' => $agent->id]);
        Ticket::factory()->create(['customer_id' => $c2->id, 'assigned_agent_id' => $otherAgent->id]);

        Sanctum::actingAs($c1);
        $this->getJson('/api/tickets')->assertOk()->assertJsonCount(1, 'data');

        Sanctum::actingAs($agent);
        $this->getJson('/api/tickets')->assertOk()->assertJsonCount(2, 'data'); // own + unassigned

        Sanctum::actingAs($admin);
        $this->getJson('/api/tickets')->assertOk()->assertJsonCount(3, 'data');
    }

    public function test_ticket_list_can_be_filtered_by_status(): void
    {
        $admin = User::factory()->admin()->create();
        Ticket::factory()->create(['status' => 'open']);
        Ticket::factory()->create(['status' => 'resolved']);

        Sanctum::actingAs($admin);

        $this->getJson('/api/tickets?status=resolved')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/tickets?status=bogus')->assertStatus(422)->assertJsonValidationErrors(['status']);
    }

    // ---- show ---------------------------------------------------------------

    public function test_customer_cannot_view_someone_elses_ticket(): void
    {
        $ticket = Ticket::factory()->create();
        Sanctum::actingAs(User::factory()->create());

        $this->getJson("/api/tickets/{$ticket->id}")->assertStatus(403);
    }

    public function test_owner_can_view_their_ticket(): void
    {
        $customer = User::factory()->create();
        $ticket = Ticket::factory()->create(['customer_id' => $customer->id]);
        Sanctum::actingAs($customer);

        $this->getJson("/api/tickets/{$ticket->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $ticket->id);
    }

    public function test_unknown_ticket_returns_json_404(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/tickets/999999')
            ->assertStatus(404)
            ->assertJsonPath('message', 'Resource not found.');
    }

    // ---- update -------------------------------------------------------------

    public function test_customer_can_edit_own_open_ticket(): void
    {
        $customer = User::factory()->create();
        $ticket = Ticket::factory()->create(['customer_id' => $customer->id]);
        Sanctum::actingAs($customer);

        $this->patchJson("/api/tickets/{$ticket->id}", ['subject' => 'Updated subject line'])
            ->assertOk()
            ->assertJsonPath('data.subject', 'Updated subject line');
    }

    public function test_customer_cannot_change_priority_or_assignment(): void
    {
        $customer = User::factory()->create();
        $agent = User::factory()->agent()->create();
        $ticket = Ticket::factory()->create(['customer_id' => $customer->id]);
        Sanctum::actingAs($customer);

        $this->patchJson("/api/tickets/{$ticket->id}", ['priority' => 'urgent', 'assigned_agent_id' => $agent->id])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['priority', 'assigned_agent_id']);
    }

    public function test_customer_can_close_but_not_edit_a_closed_ticket(): void
    {
        $customer = User::factory()->create();
        $ticket = Ticket::factory()->create(['customer_id' => $customer->id]);
        Sanctum::actingAs($customer);

        $this->patchJson("/api/tickets/{$ticket->id}", ['status' => 'closed'])
            ->assertOk()
            ->assertJsonPath('data.status', 'closed');

        $this->patchJson("/api/tickets/{$ticket->id}", ['subject' => 'Trying to edit again'])
            ->assertStatus(403);
    }

    public function test_empty_update_is_rejected(): void
    {
        $customer = User::factory()->create();
        $ticket = Ticket::factory()->create(['customer_id' => $customer->id]);
        Sanctum::actingAs($customer);

        $this->patchJson("/api/tickets/{$ticket->id}", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['payload']);
    }

    public function test_agent_can_change_status_and_priority(): void
    {
        $agent = User::factory()->agent()->create();
        $ticket = Ticket::factory()->create(['assigned_agent_id' => $agent->id]);
        Sanctum::actingAs($agent);

        $this->patchJson("/api/tickets/{$ticket->id}", ['status' => 'waiting_on_customer', 'priority' => 'urgent'])
            ->assertOk()
            ->assertJsonPath('data.status', 'waiting_on_customer')
            ->assertJsonPath('data.priority', 'urgent');

        $fresh = $ticket->fresh();
        $this->assertTrue($fresh->first_response_due_at->equalTo($fresh->created_at->copy()->addMinutes(30)));
    }

    public function test_agent_can_assign_only_themselves(): void
    {
        $agent = User::factory()->agent()->create();
        $other = User::factory()->agent()->create();
        $ticket = Ticket::factory()->create(); // unassigned
        Sanctum::actingAs($agent);

        $this->patchJson("/api/tickets/{$ticket->id}", ['assigned_agent_id' => $other->id])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['assigned_agent_id']);

        $this->patchJson("/api/tickets/{$ticket->id}", ['assigned_agent_id' => $agent->id])
            ->assertOk()
            ->assertJsonPath('data.assigned_agent.id', $agent->id);
    }

    public function test_agent_cannot_touch_a_ticket_assigned_to_someone_else(): void
    {
        $agent = User::factory()->agent()->create();
        $other = User::factory()->agent()->create();
        $ticket = Ticket::factory()->create(['assigned_agent_id' => $other->id]);
        Sanctum::actingAs($agent);

        $this->patchJson("/api/tickets/{$ticket->id}", ['status' => 'resolved'])->assertStatus(403);
    }

    public function test_agent_cannot_edit_customer_content(): void
    {
        $agent = User::factory()->agent()->create();
        $ticket = Ticket::factory()->create(['assigned_agent_id' => $agent->id]);
        Sanctum::actingAs($agent);

        $this->patchJson("/api/tickets/{$ticket->id}", ['subject' => 'Rewriting the customer subject'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['subject']);
    }

    public function test_admin_can_assign_an_agent_but_not_a_customer(): void
    {
        $admin = User::factory()->admin()->create();
        $agent = User::factory()->agent()->create();
        $customer = User::factory()->create();
        $ticket = Ticket::factory()->create();
        Sanctum::actingAs($admin);

        $this->patchJson("/api/tickets/{$ticket->id}", ['assigned_agent_id' => $customer->id])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['assigned_agent_id']);

        $this->patchJson("/api/tickets/{$ticket->id}", ['assigned_agent_id' => $agent->id])
            ->assertOk()
            ->assertJsonPath('data.assigned_agent.id', $agent->id);
    }

    // ---- delete -------------------------------------------------------------

    public function test_only_admin_can_delete_a_ticket(): void
    {
        $customer = User::factory()->create();
        $agent = User::factory()->agent()->create();
        $admin = User::factory()->admin()->create();
        $ticket = Ticket::factory()->create(['customer_id' => $customer->id, 'assigned_agent_id' => $agent->id]);

        Sanctum::actingAs($customer);
        $this->deleteJson("/api/tickets/{$ticket->id}")->assertStatus(403);

        Sanctum::actingAs($agent);
        $this->deleteJson("/api/tickets/{$ticket->id}")->assertStatus(403);

        Sanctum::actingAs($admin);
        $this->deleteJson("/api/tickets/{$ticket->id}")->assertNoContent();

        $this->assertSoftDeleted('tickets', ['id' => $ticket->id]);
    }
}
