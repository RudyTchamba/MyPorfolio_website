<?php

namespace App\Analytics;

use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Answers with the `Report` contract (resources/js/admin/analytics/types.ts, docs/analytics.md).
 * `null` means not known; a day on which nothing was being measured is null, never zero.
 */
final class ReportBuilder
{
    private const SOURCES = ['direct' => 'Direct', 'search' => 'Search engines', 'social' => 'Social networks', 'referral' => 'Links on other sites', 'other' => 'Other'];

    private const DEVICES = ['phone' => 'Phone', 'desktop' => 'Computer', 'tablet' => 'Tablet'];

    private const BROWSERS = ['chrome' => 'Chrome', 'safari' => 'Safari', 'edge' => 'Edge', 'firefox' => 'Firefox', 'other' => 'Other browsers'];

    private const SYSTEMS = ['android' => 'Android', 'windows' => 'Windows', 'ios' => 'iOS and iPadOS', 'macos' => 'macOS', 'linux' => 'Linux', 'other' => 'Other systems'];

    private const REFERRERS = 7;

    private string $today;

    private string $detailFrom;

    /** @var array<string, object> measured days */
    private array $rows = [];

    /** @var array<string, list<list<object>>> */
    private array $raw = [];

    private array $cache = [];

    public function build(string $from, string $to): array
    {
        $now = Calendar::now();
        $this->today = $now->toDateString();
        $this->detailFrom = Calendar::detailFrom();
        if (Collection::active()) {
            Days::mark($this->today);
        }

        $length = Calendar::length($from, $to);
        $previous = [Calendar::add($from, -$length), Calendar::add($from, -1)];
        $grain = $length === 1 ? 'hour' : ($length <= 92 ? 'day' : ($length <= 200 ? 'week' : 'month'));
        // A period ending today stops at this hour; so does the one it is compared with, to be fair.
        $partial = $to === $this->today;
        $upto = $partial ? (int) $now->format('G') : 23;

        $this->rows = DB::table('analytics_daily')->whereBetween('day', [$previous[0], $to])->get()->keyBy('day')->all();
        $since = DB::table('analytics_state')->where('key', 'first_day')->value('value');

        // A comparison needs the whole of the period before: half a period would flatter the change.
        $comparable = $since !== null && $previous[0] >= $since && $previous[0] >= Calendar::earliest()
            && collect(Calendar::days(...$previous))->every(fn ($d) => isset($this->rows[$d]));

        $days = $this->period($from, $to, $upto);
        $before = $comparable ? $this->period($previous[0], $previous[1], $upto) : [];

        $totals = $this->totals($days, $this->visitors($from, $to, $upto));
        $previousTotals = $comparable ? $this->totals($before, $this->visitors($previous[0], $previous[1], $upto)) : null;

        $buckets = $this->buckets($from, $to, $grain, $upto);
        $series = $this->series($buckets, $from, $grain, $upto, true);
        $previousSeries = $this->series($buckets, $previous[0], $grain, $upto, $comparable);

        $gaps = [];
        if ($totals['estimatedVisitors'] === null) {
            $gaps['estimatedVisitors'] = 'retention';
        }
        if ($previousTotals && $previousTotals['estimatedVisitors'] === null) {
            $gaps['previousVisitors'] = 'retention';
        }
        if ($totals['visibleSeconds'] === null) {
            $gaps['visibleSeconds'] = 'not-measured';
        }
        $gaps['countries'] = 'not-measured';

        return [
            'range' => compact('from', 'to'),
            'previousRange' => ['from' => $previous[0], 'to' => $previous[1]],
            'timeZone' => config('analytics.zone'),
            'retention' => ['detailMonths' => config('retention.analytics_detail_months')],
            'generatedAt' => CarbonImmutable::now('UTC')->format('Y-m-d\TH:i:s\Z'),
            'granularity' => $grain,
            'partial' => $partial,
            'status' => $since === null ? 'never' : ($to < $since ? 'before' : ($totals['sessions'] ? 'ok' : 'quiet')),
            'measuredSince' => $since,
            'totals' => $totals,
            'previous' => $previousTotals,
            'series' => $series,
            'previousSeries' => $previousSeries,
            'pages' => $this->pages($days, $before, $comparable, $from, $to, $upto, $grain, $buckets),
            'events' => $this->events($days, $before, $comparable),
            'sources' => $this->shares(self::SOURCES, 'sources', $days, $before, $comparable),
            'referrers' => $this->referrers($days, $before, $comparable),
            'countries' => null,
            'devices' => $this->devices($days, $before, $comparable),
            'browsers' => $this->shares(self::BROWSERS, 'browsers', $days, $before, $comparable),
            'systems' => $this->shares(self::SYSTEMS, 'systems', $days, $before, $comparable),
            'heatmap' => $this->heatmap($days),
            'gaps' => $gaps,
        ];
    }

    private function raw(string $day): array
    {
        return $this->raw[$day] ??= Days::sessions($day);
    }

    /** One day's totals, or null when nothing was being measured then. */
    private function day(string $day, int $upto = 23): ?array
    {
        if (! isset($this->rows[$day])) {
            return null;
        }
        // A cut day is computed from its events, as long as they are still kept.
        if ($day === $this->today || ($upto < 23 && $day >= $this->detailFrom)) {
            return $this->cache["$day:$upto"] ??= Days::total(array_values(array_filter($this->raw($day), fn ($s) => $s[0]->hour <= $upto)));
        }

        return $this->cache[$day] ??= Days::stored($day, $this->rows[$day]);
    }

    /** @return array<string, array> measured days of a range, keyed by date; the last one cut at `$upto` */
    private function period(string $from, string $to, int $upto): array
    {
        $out = [];
        foreach (Calendar::days($from, $to) as $date) {
            if ($data = $this->day($date, $date === $to ? $upto : 23)) {
                $out[$date] = $data;
            }
        }

        return $out;
    }

    /** Distinct identifiers over a span, or null when its detailed events have been deleted. */
    private function visitors(string $from, string $to, int $upto): ?int
    {
        if ($from < $this->detailFrom) {
            return null;
        }

        return $this->between($from, $to, $upto)->distinct()->count('visitor_id');
    }

    private function between(string $from, string $to, int $upto)
    {
        return DB::table('analytics_events')->whereBetween('day', [$from, $to])
            ->where(fn ($q) => $q->where('day', '<', $to)->orWhere('hour', '<=', $upto));
    }

    private function totals(array $days, ?int $visitors): array
    {
        $sum = fn (string $key) => array_sum(array_column($days, $key));
        $sessions = $sum('sessions');

        return [
            'estimatedVisitors' => $visitors,
            'sessions' => $sessions,
            'identifiedSessions' => $sum('identified'),
            'pageviews' => $sum('pageviews'),
            'bounces' => $sum('bounces'),
            // Visits without a single time report: unknown, not zero seconds.
            'visibleSeconds' => $sessions > 0 && $sum('timed') === 0 ? null : $sum('seconds'),
            'interactions' => $sum('interactions'),
            'projectSessions' => $sum('projectSessions'),
            'researchSessions' => $sum('researchSessions'),
            'contactSessions' => $sum('contactSessions'),
        ];
    }

    /** Points of the series, as offsets from the start of a period. */
    private function buckets(string $from, string $to, string $grain, int $upto): array
    {
        if ($grain === 'hour') {
            return array_map(fn ($h) => ['hour' => $h, 'label' => sprintf('%02d:00', $h)], range(0, $upto));
        }
        $n = Calendar::length($from, $to);
        $out = [];
        for ($i = 0; $i < $n;) {
            $start = Calendar::add($from, $i);
            $j = $i + 1;
            if ($grain === 'week') {
                $j = min($n, $i + 7);
            } elseif ($grain === 'month') {
                while ($j < $n && substr(Calendar::add($from, $j), 0, 7) === substr($start, 0, 7)) {
                    $j++;
                }
            }
            $date = Calendar::day($start);
            $out[] = ['from' => $i, 'to' => $j - 1, 'label' => match ($grain) {
                'day' => $date->format('j M'),
                'week' => 'Week of '.$date->format('j M'),
                default => $date->format('M y'),
            }];
            $i = $j;
        }

        return $out;
    }

    /** The labels are those of the current period, so that both lines line up point by point. */
    private function series(array $buckets, string $start, string $grain, int $upto, bool $measured): array
    {
        $last = count($buckets) - 1;

        return array_map(function (array $b, int $i) use ($start, $grain, $upto, $measured, $last) {
            if ($grain === 'hour') {
                $data = null;
                if ($measured && isset($this->rows[$start]) && $start >= $this->detailFrom) {
                    $own = array_values(array_filter($this->raw($start), fn ($s) => $s[0]->hour === $b['hour']));
                    $data = Days::total($own);
                }

                return ['start' => $start, 'label' => $b['label'], 'totals' => $data ? $this->totals([$data], $data['visitors']) : null];
            }
            $from = Calendar::add($start, $b['from']);
            $to = Calendar::add($start, $b['to']);
            $own = $measured ? array_values($this->period($from, $to, $i === $last ? $upto : 23)) : [];
            $totals = null;
            if ($own) {
                $visitors = $from < $this->detailFrom ? null
                    : ($grain === 'day' ? $own[0]['visitors'] : $this->visitors($from, $to, $i === $last ? $upto : 23));
                $totals = $this->totals($own, $visitors);
            }

            return ['start' => $from, 'label' => $b['label'], 'totals' => $totals];
        }, $buckets, array_keys($buckets));
    }

    private function pages(array $days, array $before, bool $comparable, string $from, string $to, int $upto, string $grain, array $buckets): array
    {
        $sum = function (array $list) {
            $out = [];
            foreach ($list as $day) {
                foreach ($day['pages'] as $path => [$views, $seconds, $timed]) {
                    $out[$path] ??= [0, 0, 0];
                    $out[$path] = [$out[$path][0] + $views, $out[$path][1] + $seconds, $out[$path][2] + $timed];
                }
            }

            return $out;
        };
        $now = $sum($days);
        $then = $sum($before);
        $catalogue = Paths::catalogue();
        foreach ($now as $path => [$views]) {
            if ($views && ! isset($catalogue[$path])) {
                // Opened once, no longer part of the site: shown under its address.
                $catalogue[$path] = ['title' => $path, 'section' => Paths::section($path), 'detail' => Paths::entry($path) !== null];
            }
        }
        $visitors = $from >= $this->detailFrom
            ? $this->between($from, $to, $upto)->where('name', 'page_view')->groupBy('path')
                ->selectRaw('path, count(distinct visitor_id) as n')->pluck('n', 'path')->all()
            : null;

        $hourly = [];
        if ($grain === 'hour' && isset($this->rows[$from])) {
            foreach ($buckets as $b) {
                $hourly[] = Days::total(array_values(array_filter($this->raw($from), fn ($s) => $s[0]->hour === $b['hour'])))['pages'];
            }
        }

        $out = [];
        foreach ($catalogue as $path => $page) {
            [$views, $seconds, $timed] = $now[$path] ?? [0, 0, 0];
            if ($grain === 'hour') {
                $trend = $hourly ? array_map(fn ($pages) => $pages[$path][0] ?? 0, $hourly) : array_fill(0, count($buckets), null);
            } else {
                $trend = array_map(function (array $b) use ($from, $days, $path) {
                    $own = [];
                    for ($i = $b['from']; $i <= $b['to']; $i++) {
                        if ($day = $days[Calendar::add($from, $i)] ?? null) {
                            $own[] = $day;
                        }
                    }

                    return $own ? array_sum(array_map(fn ($d) => $d['pages'][$path][0] ?? 0, $own)) : null;
                }, $buckets);
            }
            $out[] = [
                'path' => $path,
                'title' => $page['title'],
                'section' => $page['section'],
                'detail' => $page['detail'],
                'views' => $views,
                'visitors' => $visitors === null ? null : (int) ($visitors[$path] ?? 0),
                'averageSeconds' => $views && $timed ? (int) round($seconds / $views) : null,
                'previousViews' => $comparable ? ($then[$path][0] ?? 0) : null,
                'trend' => $trend,
            ];
        }

        return $out;
    }

    private function count(array $days, string $field, string $key): int
    {
        return array_sum(array_map(fn ($d) => $d[$field][$key] ?? 0, $days));
    }

    private function events(array $days, array $before, bool $comparable): array
    {
        $available = Events::available();
        $out = [];
        foreach ([...array_keys(Events::CLICKS), Events::SENT] as $id) {
            $count = $this->count($days, 'events', $id);
            if ($count || in_array($id, $available, true)) {
                $out[] = ['id' => $id, 'count' => $count, 'previous' => $comparable ? $this->count($before, 'events', $id) : null];
            }
        }

        return $out;
    }

    private function shares(array $keys, string $field, array $days, array $before, bool $comparable): array
    {
        return array_map(fn ($key, $label) => [
            'key' => $key,
            'label' => $label,
            'sessions' => $this->count($days, $field, $key),
            'previous' => $comparable ? $this->count($before, $field, $key) : null,
        ], array_keys($keys), array_values($keys));
    }

    private function referrers(array $days, array $before, bool $comparable): array
    {
        $totals = [];
        foreach ($days as $day) {
            foreach ($day['referrers'] as $host => $count) {
                $totals[$host] = ($totals[$host] ?? 0) + $count;
            }
        }
        $others = $totals['others'] ?? 0;
        unset($totals['others']);
        arsort($totals);
        $top = array_slice($totals, 0, self::REFERRERS, true);
        $others += array_sum($totals) - array_sum($top);
        $out = [];
        foreach ($top as $host => $count) {
            $out[] = ['key' => $host, 'label' => $host, 'sessions' => $count, 'previous' => $comparable ? $this->count($before, 'referrers', $host) : null];
        }
        if ($others) {
            $previous = null;
            if ($comparable) {
                $previous = 0;
                foreach ($before as $day) {
                    $previous += array_sum(array_diff_key($day['referrers'], $top));
                }
            }
            $out[] = ['key' => 'others', 'label' => 'Other sites', 'sessions' => $others, 'previous' => $previous];
        }

        return $out;
    }

    private function devices(array $days, array $before, bool $comparable): array
    {
        $sum = function (array $list, string $key, int $i) {
            return array_sum(array_map(fn ($d) => $d['devices'][$key][$i] ?? 0, $list));
        };

        return array_map(fn ($key, $label) => [
            'key' => $key,
            'label' => $label,
            'sessions' => $sum($days, $key, 0),
            'previousSessions' => $comparable ? $sum($before, $key, 0) : null,
            'pageviews' => $sum($days, $key, 1),
            'projectSessions' => $sum($days, $key, 2),
            'researchSessions' => $sum($days, $key, 3),
            'contactSessions' => $sum($days, $key, 4),
        ], array_keys(self::DEVICES), array_values(self::DEVICES));
    }

    /** Sessions by weekday (Monday first) and hour. */
    private function heatmap(array $days): array
    {
        $map = array_fill(0, 7, array_fill(0, 24, 0));
        foreach ($days as $date => $day) {
            $weekday = Calendar::weekday($date);
            foreach ($day['hours'] as $hour => $count) {
                $map[$weekday][$hour] += $count;
            }
        }

        return $map;
    }
}
