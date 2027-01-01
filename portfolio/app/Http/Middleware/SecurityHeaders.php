<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Vite;

class SecurityHeaders
{
    public function handle(Request $request, Closure $next)
    {
        $nonce = Vite::useCspNonce();
        $response = $next($request);

        // The Vite dev server (npm run dev) is a second origin; it exists in local development only.
        // It can serve assets under either loopback name, whichever one public/hot holds.
        $dev = $devSocket = '';
        if (app()->isLocal() && is_file(public_path('hot'))) {
            $hot = trim(file_get_contents(public_path('hot')));
            foreach (array_unique([str_replace('//127.0.0.1', '//localhost', $hot), str_replace('//localhost', '//127.0.0.1', $hot)]) as $origin) {
                $dev .= " $origin";
                $devSocket .= ' '.preg_replace('#^http#', 'ws', $origin);
            }
        }

        // The dashboard shows the draft preview in a frame of its own origin. Nothing else may be framed.
        $preview = $request->is('admin/preview/*');
        $admin = $request->is('admin', 'admin/*');

        $response->headers->set('Content-Security-Policy', implode('; ', [
            "default-src 'self'",
            "script-src 'self' 'nonce-$nonce'$dev",
            "style-src 'self' 'unsafe-inline'$dev",
            "img-src 'self' data: blob:$dev",
            "font-src 'self' data:$dev",
            "connect-src 'self'$dev$devSocket",
            'frame-src https://www.youtube-nocookie.com https://player.vimeo.com'.($admin ? " 'self'" : ''),
            'frame-ancestors '.($preview ? "'self'" : "'none'"),
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
        ]));
        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('X-Frame-Options', $preview ? 'SAMEORIGIN' : 'DENY');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->headers->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
        if ($admin) {
            $response->headers->set('Cache-Control', 'no-store, private');
            $response->headers->set('X-Robots-Tag', 'noindex, nofollow');
        }

        return $response;
    }
}
