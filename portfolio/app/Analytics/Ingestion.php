<?php

namespace App\Analytics;

use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

/** The only way an event is written. */
final class Ingestion
{
    /** Longest visible time one report may add for a page. */
    public const MAX_SECONDS = 1800;

    /** True when this request may be measured at all. */
    public static function allows(Request $request, bool $consent): bool
    {
        if (! Collection::active() || Auth::check()) {
            return false;
        }
        if ($request->header('Sec-GPC') === '1' || Visitor::isBot((string) $request->userAgent())) {
            return false;
        }

        return $consent;
    }

    /** A keyed hash, so that no network address is ever written, not even into the rate limiter. */
    public static function throttled(Request $request, int $events = 1): bool
    {
        $key = 'analytics:'.hash_hmac('sha256', (string) $request->ip(), (string) config('app.key'));

        return RateLimiter::increment($key, 60, $events) > config('analytics.rate_per_minute')
            || RateLimiter::increment('analytics:all', 86400, $events) > config('analytics.events_per_day');
    }

    private ?array $pages = null;

    /** @param list<array> $events already validated */
    public function store(Request $request, array $events): int
    {
        $stored = 0;
        $agent = Visitor::describe((string) $request->userAgent());
        foreach ($events as $event) {
            $stored += $this->one($request, $agent, $event) ? 1 : 0;
        }

        return $stored;
    }

    private function one(Request $request, array $agent, array $event): bool
    {
        $now = CarbonImmutable::now('UTC');
        $at = CarbonImmutable::parse($event['occurred_at'])->utc();
        // A clock that is a day out would put figures in the wrong period.
        if (abs($now->diffInHours($at)) > 24) {
            return false;
        }
        $at = $at->min($now);
        $path = isset($event['path']) ? Paths::normalise($event['path']) : null;
        // An address that is not a page of the site would otherwise end up in the long-term totals.
        if ($event['name'] !== 'contact_accepted' && ($path === null || ! isset(($this->pages ??= Paths::catalogue())[$path]))) {
            return false;
        }

        return DB::transaction(function () use ($request, $agent, $event, $now, $at, $path) {
            // Events of one session are written one at a time, so they agree on when it began.
            DB::select('select pg_advisory_xact_lock(hashtext(?))', [$event['session_id']]);
            $first = DB::table('analytics_events')->where('session_id', $event['session_id'])->orderBy('id')->first();

            if ($event['name'] === 'interaction' && DB::table('analytics_events')
                ->where('session_id', $event['session_id'])->where('element', $event['element'])
                ->whereBetween('occurred_at', [$at->subSecond()->toIso8601String(), $at->addSecond()->toIso8601String()])->exists()) {
                return false;
            }

            $local = $at->setTimezone(config('analytics.zone'));
            $referrer = $first ? $first->referrer_host : $this->host($event['referrer_host'] ?? null);
            $own = (string) $request->getHost();
            $day = $first->day ?? $local->toDateString();
            $inserted = DB::table('analytics_events')->insertOrIgnore([
                'event_id' => $event['event_id'],
                'name' => $event['name'],
                'element' => $event['name'] === 'interaction' ? $event['element'] : null,
                'occurred_at' => $at->toIso8601String(),
                'received_at' => $now->toIso8601String(),
                'day' => $day,
                'hour' => $first->hour ?? (int) $local->format('G'),
                'session_id' => $event['session_id'],
                'visitor_id' => $first ? $first->visitor_id : ($event['visitor_id'] ?? null),
                'path' => $path,
                'seconds' => $event['name'] === 'visible_time' ? min(self::MAX_SECONDS, (int) $event['seconds']) : null,
                'device' => $first->device ?? $agent['device'],
                'browser' => $first->browser ?? $agent['browser'],
                'os' => $first->os ?? $agent['os'],
                'source' => $first->source ?? Visitor::source($referrer, $own),
                'referrer_host' => $referrer === $own ? null : $referrer,
            ]);
            if (! $inserted) {
                return false;
            }
            // The day has changed: its totals will be computed again when next asked for.
            DB::table('analytics_daily')->upsert([['day' => $day, 'data' => null, 'computed_at' => null]], ['day'], ['data', 'computed_at']);
            DB::table('analytics_state')->insertOrIgnore(['key' => 'first_day', 'value' => $day]);

            return true;
        });
    }

    private function host(?string $value): ?string
    {
        $value = strtolower((string) $value);
        $value = preg_replace('/^www\./', '', $value);

        return preg_match('/^[a-z0-9.-]{3,120}$/', $value) ? $value : null;
    }

    /**
     * Called by the contact form once a message has been accepted. The browser passes its identifiers
     * only when the visitor agreed to measurement; without them nothing is recorded here (the message
     * itself is stored either way).
     */
    public static function contactAccepted(Request $request): void
    {
        $given = $request->input('_analytics');
        if (! is_array($given) || ! Str::isUuid($given['session_id'] ?? '') || ! self::allows($request, true)) {
            return;
        }
        rescue(fn () => (new self)->store($request, [[
            'event_id' => (string) Str::uuid(),
            'name' => 'contact_accepted',
            'occurred_at' => now()->toIso8601String(),
            'session_id' => $given['session_id'],
            'visitor_id' => Str::isUuid($given['visitor_id'] ?? '') ? $given['visitor_id'] : null,
            'path' => '/contact',
        ]]));
    }
}
