<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

/** Idle expiry comes from the session lifetime; this adds an absolute limit. */
class AdminSession
{
    private const MAX_SECONDS = 12 * 60 * 60;

    public function handle(Request $request, Closure $next)
    {
        if (Auth::check() && now()->timestamp - (int) $request->session()->get('signed_in_at', 0) > self::MAX_SECONDS) {
            Auth::logout();
            $request->session()->invalidate();

            return redirect('/admin/login');
        }

        // Dashboard data kept in browser history is encrypted, and unreadable after sign-out.
        Inertia::encryptHistory();

        return $next($request);
    }
}
