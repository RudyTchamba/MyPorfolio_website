<?php

namespace App\Analytics;

use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Totals of one day (or of one hour of it), from the events. These add up from day to day; distinct
 * visitors over a longer period do not, and are counted on the identifiers instead.
 */
final class Days
{
    /** A day on which measurement ran and nobody came. */
    public static function empty(): array
    {
        return [
            'sessions' => 0, 'identified' => 0, 'visitors' => 0, 'pageviews' => 0, 'bounces' => 0,
            'seconds' => 0, 'timed' => 0, 'interactions' => 0,
            'projectSessions' => 0, 'researchSessions' => 0, 'contactSessions' => 0,
            'hours' => array_fill(0, 24, 0), 'pages' => [], 'events' => [],
            'sources' => [], 'referrers' => [], 'browsers' => [], 'systems' => [], 'devices' => [],
        ];
    }

    /** Every event of a day, grouped by session. */
    public static function sessions(string $day): array
    {
        return DB::table('analytics_events')->where('day', $day)->orderBy('id')
            ->get(['session_id', 'visitor_id', 'name', 'element', 'hour', 'path', 'seconds', 'device', 'browser', 'os', 'source', 'referrer_host'])
            ->groupBy('session_id')->map(fn ($events) => $events->all())->values()->all();
    }

    /** @param list<list<object>> $sessions */
    public static function total(array $sessions): array
    {
        $out = self::empty();
        $visitors = [];
        $add = function (array &$map, string $key, int $by = 1) {
            $map[$key] = ($map[$key] ?? 0) + $by;
        };

        foreach ($sessions as $events) {
            $first = $events[0];
            $views = 0;
            $acted = false;
            $reached = ['projects' => false, 'research' => false, 'contact' => false];
            foreach ($events as $event) {
                if ($event->name === 'page_view') {
                    $views++;
                    $out['pages'][$event->path] ??= [0, 0, 0];
                    $out['pages'][$event->path][0]++;
                    if ($kind = Paths::entry($event->path)) {
                        $reached[$kind] = true;
                    }
                } elseif ($event->name === 'visible_time') {
                    $out['seconds'] += $event->seconds;
                    $out['timed']++;
                    $out['pages'][$event->path] ??= [0, 0, 0];
                    $out['pages'][$event->path][1] += $event->seconds;
                    $out['pages'][$event->path][2]++;
                } elseif ($event->name === 'interaction') {
                    $out['interactions']++;
                    $acted = true;
                    $add($out['events'], $event->element);
                    $reached['contact'] = $reached['contact'] || (Events::CLICKS[$event->element] ?? false);
                } elseif ($event->name === 'contact_accepted') {
                    $acted = true;
                    $add($out['events'], Events::SENT);
                    $reached['contact'] = true;
                }
            }

            $out['sessions']++;
            $out['hours'][$first->hour]++;
            $out['pageviews'] += $views;
            $out['bounces'] += $views === 1 && ! $acted ? 1 : 0;
            if ($first->visitor_id) {
                $out['identified']++;
                $visitors[$first->visitor_id] = true;
            }
            $out['projectSessions'] += $reached['projects'] ? 1 : 0;
            $out['researchSessions'] += $reached['research'] ? 1 : 0;
            $out['contactSessions'] += $reached['contact'] ? 1 : 0;
            $add($out['sources'], $first->source);
            if ($first->referrer_host) {
                $add($out['referrers'], $first->referrer_host);
            }
            $add($out['browsers'], $first->browser);
            $add($out['systems'], $first->os);
            $device = $out['devices'][$first->device] ?? [0, 0, 0, 0, 0];
            $out['devices'][$first->device] = [
                $device[0] + 1, $device[1] + $views, $device[2] + ($reached['projects'] ? 1 : 0),
                $device[3] + ($reached['research'] ? 1 : 0), $device[4] + ($reached['contact'] ? 1 : 0),
            ];
        }
        $out['visitors'] = count($visitors);

        return $out;
    }

    /** Stored totals, computed and saved first when they are missing and the events are still there. */
    public static function stored(string $day, ?object $row): array
    {
        if ($row?->data !== null) {
            return json_decode($row->data, true) + self::empty();
        }
        $data = self::total(self::sessions($day));
        if ($day < Calendar::today()) {
            self::save($day, $data);
        }

        return $data;
    }

    public static function save(string $day, array $data): void
    {
        DB::table('analytics_daily')->upsert(
            [['day' => $day, 'data' => json_encode($data), 'computed_at' => CarbonImmutable::now('UTC')->toIso8601String()]],
            ['day'], ['data', 'computed_at'],
        );
    }

    /** Records that measurement was running that day, so that a day without visits reads as zero. */
    public static function mark(string $day): void
    {
        DB::table('analytics_daily')->insertOrIgnore(['day' => $day]);
    }
}
