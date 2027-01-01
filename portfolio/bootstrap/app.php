<?php

use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\SecurityHeaders;
use App\Models\Setting;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->encryptCookies(except: ['nav_mode', 'theme']);
        $middleware->web(append: [HandleInertiaRequests::class, SecurityHeaders::class]);
        $middleware->authenticateSessions();
        $middleware->redirectGuestsTo('/admin/login');
        $middleware->redirectUsersTo('/admin');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->respond(function (Response $response) {
            $status = $response->getStatusCode();
            if ($status === 419) {
                return back()->with('status', 'The page expired. Please try again.');
            }
            $friendly = [403, 404, 429];
            if (! app()->isProduction() ? in_array($status, $friendly) : in_array($status, [...$friendly, 500, 503])) {
                // An unmatched address never reached SetLocale, so the language is read from the address.
                $french = request()->is('fr', 'fr/*') && rescue(fn () => Setting::current()->french_enabled, false, report: false);
                app()->setLocale($french ? 'fr' : 'en');

                return Inertia::render('Error', ['status' => $status, 'locale' => app()->getLocale()])
                    ->toResponse(request())->setStatusCode($status);
            }

            return $response;
        });
    })->create();
