<?php

namespace App\Analytics;

use Illuminate\Support\Facades\DB;

/** Daily housekeeping: coverage, totals, and deletion of what has passed its retention period. */
final class Maintenance
{
    /** In aggregates, a referring site seen fewer times than this in a day is grouped with others. */
    private const SMALL = 5;

    public function aggregate(): int
    {
        if (Collection::active()) {
            Days::mark(Calendar::add(Calendar::today(), -1));
            Days::mark(Calendar::today());
        }
        $done = 0;
        foreach (DB::table('analytics_daily')->whereNull('data')->where('day', '<', Calendar::today())->orderBy('day')->pluck('day') as $day) {
            Days::save($day, Days::total(Days::sessions($day)));
            $done++;
        }

        return $done;
    }

    /** @return array{events: ?int, days: ?int} null where no retention period is set */
    public function prune(bool $dryRun = false): array
    {
        $detail = config('retention.analytics_detail_months');
        $aggregate = config('retention.analytics_aggregate_months');

        return [
            'events' => $detail ? $this->pruneEvents(Calendar::detailFrom(), $dryRun) : null,
            'days' => $aggregate ? $this->pruneDays(Calendar::earliest(), $dryRun) : null,
        ];
    }

    private function pruneEvents(string $detailFrom, bool $dryRun): int
    {
        $old = fn () => DB::table('analytics_events')->where('day', '<', $detailFrom);
        if ($dryRun) {
            return $old()->count();
        }
        $expiring = $old()->distinct()->pluck('day');
        $events = 0;
        DB::transaction(function () use ($expiring, $old, &$events) {
            foreach ($expiring as $day) {
                $data = Days::total(Days::sessions($day));
                $others = 0;
                foreach ($data['referrers'] as $host => $count) {
                    if ($count < self::SMALL) {
                        $others += $count;
                        unset($data['referrers'][$host]);
                    }
                }
                if ($others) {
                    $data['referrers']['others'] = $others;
                }
                Days::save($day, $data);
            }
            $events = $old()->delete();
        });

        return $events;
    }

    private function pruneDays(string $earliest, bool $dryRun): int
    {
        $old = DB::table('analytics_daily')->where('day', '<', $earliest);

        return $dryRun ? $old->count() : $old->delete();
    }
}
