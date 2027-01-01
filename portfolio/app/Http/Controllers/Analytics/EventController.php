<?php

namespace App\Http\Controllers\Analytics;

use App\Analytics\Events;
use App\Analytics\Ingestion;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * POST /api/v1/events. Public, so it trusts nothing. It answers 204 whether or not anything was kept:
 * a refused, excluded or switched-off visit is not an error.
 */
class EventController extends Controller
{
    public function __invoke(Request $request, Ingestion $ingestion)
    {
        // Nothing is even read unless collection is on.
        if (! Ingestion::allows($request, $request->boolean('consent'))) {
            return response()->noContent();
        }
        $origin = $request->headers->get('Origin');
        abort_if($origin !== null && parse_url($origin, PHP_URL_HOST) !== $request->getHost(), 403);
        abort_if(strlen((string) $request->getContent()) > 16_000, 413);

        $data = $request->validate([
            'events' => ['required', 'array', 'max:20'],
            'events.*.event_id' => ['required', 'uuid'],
            'events.*.name' => ['required', Rule::in(['page_view', 'visible_time', 'interaction'])],
            'events.*.occurred_at' => ['required', 'date'],
            'events.*.session_id' => ['required', 'uuid'],
            'events.*.visitor_id' => ['nullable', 'uuid'],
            'events.*.path' => ['required', 'string', 'max:300'],
            'events.*.element' => ['required_if:events.*.name,interaction', 'nullable', Rule::in(array_keys(Events::CLICKS))],
            'events.*.seconds' => ['required_if:events.*.name,visible_time', 'nullable', 'integer', 'min:1', 'max:86400'],
            'events.*.referrer_host' => ['nullable', 'string', 'max:120'],
        ]);
        abort_if(Ingestion::throttled($request, count($data['events'])), 429);
        $ingestion->store($request, array_values($data['events']));

        return response()->noContent();
    }
}
