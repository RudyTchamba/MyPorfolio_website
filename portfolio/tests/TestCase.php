<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Storage;

abstract class TestCase extends BaseTestCase
{
    use RefreshDatabase;

    protected $seed = true;

    protected function setUp(): void
    {
        // Uploads made by the seeder must land in the fake disk, never in the real one.
        $this->afterApplicationCreated(fn () => Storage::fake('local'));
        parent::setUp();
        $this->withoutVite();
    }

    /** Each real request starts with fresh request-scoped services; the test client must do the same. */
    public function call($method, $uri, $parameters = [], $cookies = [], $files = [], $server = [], $content = null)
    {
        $this->app->forgetScopedInstances();
        foreach (app('router')->getRoutes() as $route) {
            $route->flushController();
        }

        return parent::call($method, $uri, $parameters, $cookies, $files, $server, $content);
    }

    protected function admin(): static
    {
        $user = User::first() ?? User::create(['name' => 'Administrator', 'email' => 'owner@example.test', 'password' => 'a-long-test-password']);

        return $this->actingAs($user)->withSession(['signed_in_at' => now()->timestamp]);
    }
}
