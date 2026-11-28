<?php

namespace Tests\Feature;

use App\Models\SlaRule;
use App\Models\User;
use Database\Seeders\SlaRuleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** Route-level checks: which role may reach which endpoint. */
class RoleMiddlewareTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_get_401_on_protected_routes(): void
    {
        $this->getJson('/api/tickets')->assertStatus(401);
        $this->getJson('/api/admin/users')->assertStatus(401);
        $this->getJson('/api/sla-rules')->assertStatus(401);
    }

    public function test_customers_are_blocked_from_admin_and_staff_endpoints(): void
    {
        $this->seed(SlaRuleSeeder::class);
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/admin/users')->assertStatus(403);
        $this->postJson('/api/admin/users', [])->assertStatus(403);
        $this->getJson('/api/sla-rules')->assertStatus(403);
        $this->putJson('/api/sla-rules/' . SlaRule::first()->id, [
            'first_response_minutes' => 10, 'resolution_minutes' => 60,
        ])->assertStatus(403);
    }

    public function test_agents_can_read_sla_rules_but_not_admin_endpoints(): void
    {
        $this->seed(SlaRuleSeeder::class);
        Sanctum::actingAs(User::factory()->agent()->create());

        $this->getJson('/api/sla-rules')->assertOk()->assertJsonCount(4, 'data');
        $this->getJson('/api/admin/users')->assertStatus(403);
        $this->putJson('/api/sla-rules/' . SlaRule::first()->id, [
            'first_response_minutes' => 10, 'resolution_minutes' => 60,
        ])->assertStatus(403);
    }

    public function test_agents_and_admins_cannot_create_tickets(): void
    {
        $payload = [
            'subject' => 'Created by staff by mistake',
            'description' => 'Staff accounts should not be submitting customer tickets.',
            'category' => 'other',
        ];

        Sanctum::actingAs(User::factory()->agent()->create());
        $this->postJson('/api/tickets', $payload)->assertStatus(403);

        Sanctum::actingAs(User::factory()->admin()->create());
        $this->postJson('/api/tickets', $payload)->assertStatus(403);
    }

    public function test_admin_can_manage_users_and_sla_rules(): void
    {
        $this->seed(SlaRuleSeeder::class);
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/admin/users')->assertOk();

        $this->postJson('/api/admin/users', [
            'name' => 'New Agent',
            'email' => 'new.agent@brewbean.test',
            'password' => 'Secret123',
            'role' => 'agent',
        ])->assertCreated()->assertJsonPath('data.role', 'agent');

        $this->putJson('/api/sla-rules/' . SlaRule::where('priority', 'urgent')->first()->id, [
            'first_response_minutes' => 15, 'resolution_minutes' => 120,
        ])->assertOk()->assertJsonPath('data.first_response_minutes', 15);

        $this->putJson('/api/sla-rules/' . SlaRule::first()->id, [
            'first_response_minutes' => 100, 'resolution_minutes' => 50, // resolution < first response
        ])->assertStatus(422)->assertJsonValidationErrors(['resolution_minutes']);
    }

    public function test_admin_cannot_demote_or_deactivate_themselves(): void
    {
        $admin = User::factory()->admin()->create();
        Sanctum::actingAs($admin);

        $this->patchJson("/api/admin/users/{$admin->id}", ['is_active' => false])->assertStatus(422);
    }

    public function test_deactivated_users_are_locked_out_even_with_a_valid_token(): void
    {
        Sanctum::actingAs(User::factory()->inactive()->create());

        $this->getJson('/api/tickets')->assertStatus(403);
    }
}
