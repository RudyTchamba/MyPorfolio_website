<?php

namespace App\Providers;

use App\Services\Localizer;
use App\Services\PublicContent;
use App\Session\PrivateSessionHandler;
use Illuminate\Support\Facades\Session;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;
use Inertia\Inertia;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // One per request: the language, and whether anything fell back to English.
        $this->app->scoped(Localizer::class);
        $this->app->scoped(PublicContent::class);
    }

    public function boot(): void
    {
        // The browser tests test the built assets, even while a developer's Vite server is running.
        if ($hot = config('app.vite_hot_file')) {
            Vite::useHotFile($hot);
        }

        // The dashboard is private, so server rendering would gain nothing.
        Inertia::withoutSsr(['admin', 'admin/*']);

        // Laravel's own database sessions would store every visitor's IP address (docs/analytics.md).
        Session::extend('database', fn ($app) => new PrivateSessionHandler(
            $app['db']->connection($app['config']['session.connection']),
            $app['config']['session.table'],
            $app['config']['session.lifetime'],
            $app,
        ));

        if ($this->app->runningInConsole()) {
            $this->raiseUploadLimits();
        }
    }

    /**
     * `artisan serve` starts a second PHP process, which reads php/uploads.ini through this variable.
     * A production server sets the same two limits in its own PHP configuration.
     */
    private function raiseUploadLimits(): void
    {
        $directories = (string) getenv('PHP_INI_SCAN_DIR');
        if (in_array($this->app->basePath('php'), explode(PATH_SEPARATOR, $directories), true)) {
            return;
        }
        // The leading separator keeps PHP's own configuration directory.
        $value = $directories.PATH_SEPARATOR.$this->app->basePath('php');
        putenv("PHP_INI_SCAN_DIR=$value");
        $_ENV['PHP_INI_SCAN_DIR'] = $value;
    }
}
