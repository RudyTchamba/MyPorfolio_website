<?php

namespace App\Analytics;

use Carbon\CarbonImmutable;

/** Days and hours are cut in Africa/Douala; instants are stored in UTC. */
final class Calendar
{
    public static function now(): CarbonImmutable
    {
        return CarbonImmutable::now(config('analytics.zone'));
    }

    public static function today(): string
    {
        return self::now()->toDateString();
    }

    public static function day(string $iso): CarbonImmutable
    {
        return CarbonImmutable::parse("$iso 12:00:00", 'UTC');
    }

    public static function add(string $iso, int $days): string
    {
        return self::day($iso)->addDays($days)->toDateString();
    }

    /** Number of days in a range, both ends included. */
    public static function length(string $from, string $to): int
    {
        return (int) round(self::day($from)->diffInDays(self::day($to))) + 1;
    }

    /** @return list<string> */
    public static function days(string $from, string $to): array
    {
        $out = [];
        for ($d = $from; $d <= $to; $d = self::add($d, 1)) {
            $out[] = $d;
        }

        return $out;
    }

    /** 0 for Monday. */
    public static function weekday(string $iso): int
    {
        return self::day($iso)->dayOfWeekIso - 1;
    }

    /** The first day whose detailed events are still kept. */
    public static function detailFrom(): string
    {
        $months = config('retention.analytics_detail_months');

        return $months ? self::day(self::today())->subMonthsNoOverflow($months)->toDateString() : '2000-01-01';
    }

    /** The oldest day a report may cover. */
    public static function earliest(): string
    {
        $months = config('retention.analytics_aggregate_months');

        return $months ? self::day(self::today())->subMonthsNoOverflow($months)->addDay()->toDateString() : '2000-01-01';
    }
}
