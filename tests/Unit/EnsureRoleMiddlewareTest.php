<?php

namespace Tests\Unit;

use App\Http\Middleware\EnsureRole;
use App\Models\User;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Tests\TestCase;

/** Unit tests for the middleware logic itself (no database, no routes). */
class EnsureRoleMiddlewareTest extends TestCase
{
    private function userWith(string $role, bool $active = true): User
    {
        $user = new User();
        $user->role = $role;
        $user->is_active = $active;

        return $user;
    }

    private function callMiddleware(?User $user, string ...$roles): Response
    {
        $request = Request::create('/api/anything', 'GET');
        $request->setUserResolver(fn () => $user);

        return (new EnsureRole())->handle($request, fn () => response('passed'), ...$roles);
    }

    public function test_allows_a_user_with_a_permitted_role(): void
    {
        $response = $this->callMiddleware($this->userWith('agent'), 'agent', 'admin');

        $this->assertSame(200, $response->getStatusCode());
        $this->assertSame('passed', $response->getContent());
    }

    public function test_blocks_a_user_without_a_permitted_role(): void
    {
        $response = $this->callMiddleware($this->userWith('customer'), 'agent', 'admin');

        $this->assertSame(403, $response->getStatusCode());
    }

    public function test_returns_401_when_nobody_is_logged_in(): void
    {
        $response = $this->callMiddleware(null, 'customer');

        $this->assertSame(401, $response->getStatusCode());
    }

    public function test_blocks_deactivated_users_even_with_the_right_role(): void
    {
        $response = $this->callMiddleware($this->userWith('admin', false), 'admin');

        $this->assertSame(403, $response->getStatusCode());
    }

    public function test_role_match_is_exact(): void
    {
        $response = $this->callMiddleware($this->userWith('administrator'), 'admin');

        $this->assertSame(403, $response->getStatusCode());
    }
}
