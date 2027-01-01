<?php

namespace App\Analytics;

use App\Models\ActivityLog;
use Illuminate\Support\Facades\DB;

/**
 * Removes one person's events, found by a pseudonymous identifier, and recalculates the days they were in.
 * Totals older than the detail period hold no identifier: nothing in them can be attributed to anyone.
 */
final class Erasure
{
    /** @return array{events: int, days: int} */
    public function erase(string $identifier): array
    {
        return DB::transaction(function () use ($identifier) {
            // Whole visits, including any event in them that was sent without the visitor identifier.
            $sessions = DB::table('analytics_events')
                ->where('visitor_id', $identifier)->orWhere('session_id', $identifier)
                ->distinct()->pluck('session_id');
            $days = DB::table('analytics_events')->whereIn('session_id', $sessions)->distinct()->pluck('day');
            $events = DB::table('analytics_events')->whereIn('session_id', $sessions)->delete();

            $computed = DB::table('analytics_daily')->whereIn('day', $days)->whereNotNull('data')->pluck('day');
            foreach ($computed as $day) {
                Days::save($day, Days::total(Days::sessions($day)));
            }

            if ($events) {
                // The identifier itself is deliberately not written down.
                ActivityLog::record('deleted', 'analytics', "$events event(s) of one visitor, on request");
            }

            return ['events' => $events, 'days' => count($computed)];
        });
    }
}
