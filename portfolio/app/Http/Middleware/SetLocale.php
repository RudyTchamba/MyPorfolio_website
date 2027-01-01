<?php

namespace App\Http\Middleware;

use App\Models\Setting;
use App\Services\Localizer;
use Closure;
use Illuminate\Http\Request;

/** English lives at /, French under /fr. Previews take ?lang=fr. */
class SetLocale
{
    public function handle(Request $request, Closure $next)
    {
        $french = $request->is('fr', 'fr/*') || ($request->is('admin/preview/*') && $request->query('lang') === 'fr');
        if ($french) {
            abort_unless($request->is('admin/*') || Setting::current()->french_enabled, 404);
            app(Localizer::class)->locale = 'fr';
            app()->setLocale('fr');
        }

        return $next($request);
    }
}
