<?php

namespace Tests\Feature;

use App\Analytics\Calendar;
use App\Analytics\Collection;
use App\Analytics\ContactAccepted;
use App\Analytics\Maintenance;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Tests\TestCase;

class AnalyticsTest extends TestCase
{
    private const PHONE = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36';

    private const DESKTOP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:130.0) Gecko/20100101 Firefox/130.0';

    protected function setUp(): void
    {
        parent::setUp();
        // The application requires this file from routes/web.php; load it here when it does not yet.
        if (! collect(Route::getRoutes())->contains(fn ($r) => $r->uri() === 'api/v1/events')) {
            Route::middleware('web')->group(base_path('routes/analytics.php'));
        }
        CarbonImmutable::setTestNow('2026-12-31 10:00:00 UTC');
    }

    protected function tearDown(): void
    {
        CarbonImmutable::setTestNow();
        parent::tearDown();
    }

    private function enable(): void
    {
        config(['analytics.collection' => true, 'analytics.legal_review' => '2025-01-01', 'analytics.allow_local' => true]);
    }

    private function event(array $more = []): array
    {
        return $more + [
            'event_id' => (string) Str::uuid(), 'name' => 'page_view', 'occurred_at' => CarbonImmutable::now('UTC')->toIso8601String(),
            'session_id' => (string) Str::uuid(), 'visitor_id' => (string) Str::uuid(), 'path' => '/',
        ];
    }

    private function send(array $events, bool $consent = true, string $agent = self::DESKTOP, array $headers = [])
    {
        return $this->withHeaders($headers + ['User-Agent' => $agent])->postJson('/api/v1/events', ['consent' => $consent, 'events' => $events]);
    }

    private function report(string $from, string $to): array
    {
        return $this->admin()->getJson("/admin/api/v1/analytics/report?from=$from&to=$to")->assertOk()->json();
    }

    public function test_nothing_is_collected_unless_both_switches_are_set(): void
    {
        config(['analytics.allow_local' => true]);
        $this->assertFalse(Collection::active());
        $this->send([$this->event()])->assertNoContent();

        config(['analytics.collection' => true]);
        $this->assertFalse(Collection::active(), 'the switch alone is not enough');
        $this->send([$this->event()])->assertNoContent();

        config(['analytics.legal_review' => 'soon']);
        $this->assertFalse(Collection::active());

        config(['analytics.legal_review' => '2027-01-01']);
        $this->assertFalse(Collection::active(), 'a review dated in the future has not happened');

        $this->assertSame(0, DB::table('analytics_events')->count());
        $this->assertFalse(Collection::publicFlags()['enabled']);
    }

    public function test_development_traffic_is_excluded_by_default(): void
    {
        $this->enable();
        config(['analytics.allow_local' => false]);
        $this->assertFalse(Collection::active());
    }

    public function test_refusals_privacy_signals_the_owner_and_robots_are_not_recorded(): void
    {
        $this->enable();
        $this->send([$this->event()], consent: false)->assertNoContent();
        $this->send([$this->event()], headers: ['Sec-GPC' => '1'])->assertNoContent();
        $this->send([$this->event()], agent: 'Googlebot/2.1 (+http://www.google.com/bot.html)')->assertNoContent();
        $this->admin();
        $this->assertFalse(Collection::publicFlags()['enabled']);
        $this->send([$this->event()])->assertNoContent();
        $this->assertSame(0, DB::table('analytics_events')->count());
    }

    public function test_events_are_deduplicated_reduced_and_stored_without_an_address(): void
    {
        $this->enable();
        $view = $this->event(['path' => '/fr/projects/alerte?utm=x#top', 'referrer_host' => 'www.google.com']);
        $this->send([$view], agent: self::PHONE)->assertNoContent();
        $this->send([$view], agent: self::PHONE)->assertNoContent();
        $click = fn () => $this->event(['name' => 'interaction', 'element' => 'github', 'session_id' => $view['session_id'], 'path' => '/']);
        $this->send([$click(), $click()], agent: self::PHONE)->assertNoContent();

        $rows = DB::table('analytics_events')->orderBy('id')->get();
        $this->assertCount(2, $rows);
        $this->assertSame('/projects/alerte', $rows[0]->path);
        $this->assertSame(['phone', 'chrome', 'android', 'search', 'google.com'], [$rows[0]->device, $rows[0]->browser, $rows[0]->os, $rows[0]->source, $rows[0]->referrer_host]);
        foreach (['ip', 'ip_address', 'user_agent'] as $column) {
            $this->assertFalse(Schema::hasColumn('analytics_events', $column));
        }
        $this->assertStringNotContainsString('127.0.0.1', json_encode($rows));
    }

    public function test_invalid_events_are_refused(): void
    {
        $this->enable();
        $this->send([$this->event(['name' => 'contact_accepted'])])->assertStatus(422);
        $this->send([$this->event(['name' => 'interaction', 'element' => 'hover'])])->assertStatus(422);
        $this->send([$this->event(['session_id' => 'me'])])->assertStatus(422);
        $this->send([$this->event(['path' => '/admin/messages'])])->assertNoContent();
        $this->send([$this->event(['occurred_at' => '2026-12-01T00:00:00Z'])])->assertNoContent();
        $this->withHeaders(['User-Agent' => self::DESKTOP, 'Origin' => 'https://elsewhere.example'])
            ->postJson('/api/v1/events', ['consent' => true, 'events' => [$this->event()]])->assertForbidden();
        $this->assertSame(0, DB::table('analytics_events')->count());
    }

    public function test_the_report_is_private_and_its_period_is_checked(): void
    {
        $this->getJson('/admin/api/v1/analytics/report?from=2026-12-01&to=2026-12-31')->assertUnauthorized();
        $this->get('/admin/analytics')->assertRedirect('/admin/login');
        $this->admin();
        $this->getJson('/admin/api/v1/analytics/report?from=2026-12-31&to=2026-12-01')->assertStatus(422);
        $this->getJson('/admin/api/v1/analytics/report?from=2026-12-01&to=2027-01-05')->assertStatus(422);
        $this->getJson('/admin/api/v1/analytics/report?from=2020-01-01&to=2020-02-01')->assertStatus(422);
    }

    public function test_without_any_event_the_report_says_so(): void
    {
        $report = $this->report('2026-12-02', '2026-12-31');
        $this->assertSame('never', $report['status']);
        $this->assertNull($report['measuredSince']);
        $this->assertNull($report['previous']);
        $this->assertNull($report['countries']);
        $this->assertNull($report['series'][0]['totals'], 'an unmeasured day is a gap, not a zero');
        $this->assertCount(30, $report['series']);
        $this->assertCount(30, $report['previousSeries']);
    }

    public function test_figures_are_counted_in_douala_days(): void
    {
        $this->enable();
        // 23:30 UTC on the 30th is already the 31st in Douala.
        CarbonImmutable::setTestNow('2026-12-30 23:30:00 UTC');
        $visitor = (string) Str::uuid();
        $session = (string) Str::uuid();
        $event = fn (array $more) => $this->event($more + ['session_id' => $session, 'visitor_id' => $visitor]);
        $this->send([
            $event(['path' => '/']),
            $event(['path' => '/projects/alerte']),
            $event(['name' => 'interaction', 'element' => 'cta-touch', 'path' => '/']),
            $event(['name' => 'visible_time', 'seconds' => 40, 'path' => '/']),
        ])->assertNoContent();
        // A second visit: one page, nothing done.
        $this->send([$this->event(['path' => '/research'])], agent: self::PHONE)->assertNoContent();
        CarbonImmutable::setTestNow('2026-12-31 10:00:00 UTC');

        $report = $this->report('2026-12-31', '2026-12-31');
        $this->assertSame('ok', $report['status']);
        $this->assertSame('hour', $report['granularity']);
        $totals = $report['totals'];
        $this->assertSame([2, 2, 3, 1, 40, 1, 1, 0, 1], [
            $totals['estimatedVisitors'], $totals['sessions'], $totals['pageviews'], $totals['bounces'], $totals['visibleSeconds'],
            $totals['interactions'], $totals['projectSessions'], $totals['researchSessions'], $totals['contactSessions'],
        ]);
        $this->assertNull($report['previous'], 'the day before was not measured');
        $this->assertSame(2, $report['heatmap'][3][0], 'Thursday, 00:00 Douala');
        $home = collect($report['pages'])->firstWhere('path', '/');
        $this->assertSame([1, 1, 40], [$home['views'], $home['visitors'], $home['averageSeconds']]);
        $research = collect($report['pages'])->firstWhere('path', '/research');
        $this->assertNull($research['averageSeconds']);
        $this->assertNull($research['previousViews']);
        $this->assertSame(0, $this->report('2026-12-30', '2026-12-30')['totals']['sessions']);
    }

    public function test_a_wholly_measured_period_before_is_compared_and_contact_is_recorded_by_the_server(): void
    {
        $this->enable();
        CarbonImmutable::setTestNow('2026-12-30 09:00:00 UTC');
        $this->send([$this->event()])->assertNoContent();
        CarbonImmutable::setTestNow('2026-12-31 10:00:00 UTC');
        $session = (string) Str::uuid();
        $this->send([$this->event(['session_id' => $session, 'path' => '/contact'])])->assertNoContent();

        $request = Request::create('/contact', 'POST', ['_analytics' => ['session_id' => $session, 'visitor_id' => null]], server: ['HTTP_USER_AGENT' => self::DESKTOP]);
        app('auth')->forgetGuards();
        (new ContactAccepted)->record($request);

        $report = $this->report('2026-12-31', '2026-12-31');
        $this->assertSame(1, $report['previous']['sessions']);
        $this->assertSame(1, collect($report['events'])->firstWhere('id', 'contact-sent')['count']);
        $this->assertSame(1, $report['totals']['contactSessions']);
        $this->assertNull($report['totals']['visibleSeconds']);
        $this->assertSame('not-measured', $report['gaps']['visibleSeconds']);
        // No address is shown and no CV is published, so these cannot be triggered: left out, not zero.
        $ids = array_column($report['events'], 'id');
        $this->assertNotContains('email-link', $ids);
        $this->assertNotContains('cv-download', $ids);
    }

    public function test_old_events_are_deleted_and_their_totals_kept(): void
    {
        $this->enable();
        CarbonImmutable::setTestNow('2025-06-15 09:00:00 UTC');
        $this->send([$this->event(['referrer_host' => 'rare.example'])])->assertNoContent();
        CarbonImmutable::setTestNow('2026-12-31 10:00:00 UTC');

        $this->assertSame(1, app(Maintenance::class)->prune(dryRun: true)['events']);
        $this->assertSame(1, DB::table('analytics_events')->count(), 'a dry run deletes nothing');

        $result = app(Maintenance::class)->prune();
        $this->assertSame(1, $result['events']);
        $this->assertSame(0, DB::table('analytics_events')->count());

        $report = $this->report('2025-06-01', '2025-06-30');
        $this->assertSame(1, $report['totals']['sessions']);
        $this->assertNull($report['totals']['estimatedVisitors']);
        $this->assertSame('retention', $report['gaps']['estimatedVisitors']);
        $this->assertSame([['others', 1]], array_map(fn ($r) => [$r['key'], $r['sessions']], $report['referrers']));
        $this->assertSame('2025-06-15', $report['measuredSince']);
        $this->assertLessThan(Calendar::detailFrom(), '2025-06-15');
    }

    public function test_the_scheduled_command_marks_days_without_visits_as_zero(): void
    {
        $this->enable();
        $this->assertSame(0, Artisan::call('analytics:aggregate'));
        $this->assertSame(2, DB::table('analytics_daily')->count());
        config(['analytics.collection' => false]);
        DB::table('analytics_daily')->delete();
        Artisan::call('analytics:aggregate');
        $this->assertSame(0, DB::table('analytics_daily')->count(), 'nothing is marked while collection is off');
    }

    public function test_only_pages_the_site_has_are_counted(): void
    {
        $this->enable();
        $this->send([$this->event(['path' => '/invented-page']), $this->event(['path' => '/certifications/talend-di-etl'])])->assertNoContent();

        $this->assertSame(['/certifications/talend-di-etl'], DB::table('analytics_events')->pluck('path')->all());
    }
}
