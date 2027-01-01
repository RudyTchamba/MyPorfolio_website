<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/** Sign-in for the single administrator. There is deliberately no registration or reset by web. */
class AuthController extends Controller
{
    public function show()
    {
        return Inertia::render('Admin/Login');
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email', 'max:160'],
            'password' => ['required', 'string', 'max:200'],
        ]);

        // Count the attempt before checking it, so parallel guesses share one budget. The address is
        // only kept as a keyed hash.
        $attempts = 'login:'.hash_hmac('sha256', $this->network((string) $request->ip()), (string) config('app.key'));
        // Under a flood from many addresses each new one gets a single try. Nobody else's guessing
        // can use up the owner's own attempt.
        $allowed = RateLimiter::hit('login:all', 900) > 100 ? 1 : 5;
        if (RateLimiter::hit($attempts, 900) > $allowed) {
            throw ValidationException::withMessages(['email' => 'Too many attempts. Wait fifteen minutes and try again.']);
        }
        if (! Auth::attempt($credentials)) {
            throw ValidationException::withMessages(['email' => 'These credentials are not correct.']);
        }
        RateLimiter::clear($attempts);
        $request->session()->regenerate();
        $request->session()->put('signed_in_at', now()->timestamp);
        ActivityLog::record('signed in', 'Session', $credentials['email']);

        return redirect()->intended('/admin');
    }

    /** An IPv6 user holds a whole /64 and could change address at every attempt. */
    private function network(string $ip): string
    {
        return str_contains($ip, ':') ? bin2hex(substr((string) @inet_pton($ip), 0, 8)) : $ip;
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        Inertia::clearHistory();

        return Inertia::location('/admin/login');
    }
}
