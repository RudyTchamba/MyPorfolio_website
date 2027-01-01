<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class AccessTest extends TestCase
{
    public function test_every_admin_route_except_login_requires_authentication(): void
    {
        $checked = 0;
        foreach (Route::getRoutes() as $route) {
            if (! str_starts_with($route->uri(), 'admin') || $route->uri() === 'admin/login') {
                continue;
            }
            $this->assertContains('auth', $route->gatherMiddleware(), "{$route->uri()} is not protected");
            $uri = preg_replace(['/\{which\}/', '/\{resource\}/', '/\{action\}/', '/\{[^}]+\}/'], ['profile', 'projects', 'publish', '1'], $route->uri());
            $method = $route->methods()[0];
            $this->call($method, "/$uri")->assertRedirect('/admin/login');
            $checked++;
        }
        $this->assertGreaterThan(30, $checked);
    }

    public function test_there_is_no_registration_or_password_reset_over_the_web(): void
    {
        foreach (['/register', '/admin/register', '/forgot-password', '/admin/forgot-password'] as $path) {
            $this->assertContains($this->post($path)->status(), [404, 405], $path);
        }
    }

    public function test_the_database_refuses_a_second_account(): void
    {
        $this->admin();
        $this->expectException(UniqueConstraintViolationException::class);
        User::create(['name' => 'Other', 'email' => 'other@example.test', 'password' => 'another-long-password']);
    }

    public function test_the_owner_can_sign_in_and_out(): void
    {
        User::create(['name' => 'Administrator', 'email' => 'owner@example.test', 'password' => 'a-long-test-password']);

        $this->post('/admin/login', ['email' => 'owner@example.test', 'password' => 'wrong'])->assertSessionHasErrors('email');
        $this->assertGuest();
        $this->post('/admin/login', ['email' => 'owner@example.test', 'password' => 'a-long-test-password'])->assertRedirect('/admin');
        $this->assertAuthenticated();
        $this->post('/admin/logout');
        $this->assertGuest();
    }

    public function test_sign_in_attempts_are_limited(): void
    {
        User::create(['name' => 'Administrator', 'email' => 'owner@example.test', 'password' => 'a-long-test-password']);
        foreach (range(1, 5) as $ignored) {
            $this->post('/admin/login', ['email' => 'owner@example.test', 'password' => 'wrong']);
        }
        $this->post('/admin/login', ['email' => 'owner@example.test', 'password' => 'a-long-test-password'])->assertSessionHasErrors('email');
        $this->assertGuest();
    }

    public function test_a_session_older_than_twelve_hours_is_ended(): void
    {
        $this->admin()->withSession(['signed_in_at' => now()->subHours(13)->timestamp]);
        $this->get('/admin')->assertRedirect('/admin/login');
        $this->assertGuest();
    }

    public function test_security_headers_are_sent(): void
    {
        $response = $this->get('/')->assertOk()->assertHeader('X-Frame-Options', 'DENY');
        $policy = $response->headers->get('Content-Security-Policy');
        $this->assertStringContainsString("script-src 'self' 'nonce-", $policy);
        $this->assertStringNotContainsString("script-src 'self' 'unsafe-inline'", $policy);
        $this->admin()->get('/admin')->assertHeader('X-Robots-Tag', 'noindex, nofollow');
    }
}
