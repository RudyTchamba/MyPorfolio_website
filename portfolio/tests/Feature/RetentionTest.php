<?php

namespace Tests\Feature;

use App\Analytics\Calendar;
use App\Analytics\Collection;
use App\Analytics\Days;
use App\Models\ActivityLog;
use App\Models\ContactMessage;
use Carbon\CarbonImmutable;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class RetentionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        CarbonImmutable::setTestNow('2026-12-31 10:00:00 UTC');
        $this->travelTo(CarbonImmutable::now());
    }

    protected function tearDown(): void
    {
        CarbonImmutable::setTestNow();
        parent::tearDown();
    }

    private function message(string $createdAt): ContactMessage
    {
        $message = ContactMessage::create(['name' => 'A', 'email' => 'a@example.test', 'message' => 'Hello there, a test.', 'locale' => 'en']);
        $message->forceFill(['created_at' => $createdAt])->save();

        return $message;
    }

    private function event(string $day, string $session, ?string $visitor): void
    {
        DB::table('analytics_events')->insert([
            'event_id' => (string) Str::uuid(), 'name' => 'page_view', 'occurred_at' => "$day 09:00:00+00", 'received_at' => "$day 09:00:00+00",
            'day' => $day, 'hour' => 10, 'session_id' => $session, 'visitor_id' => $visitor, 'path' => '/',
            'device' => 'desktop', 'browser' => 'firefox', 'os' => 'linux', 'source' => 'direct',
        ]);
    }

    public function test_messages_are_never_deleted_without_a_chosen_period(): void
    {
        $this->assertNull(config('retention.contact_message_months'));
        $this->message('2020-01-01 00:00:00');

        $this->artisan('retention:prune')->expectsOutputToContain('no retention period set')->assertSuccessful();
        $this->assertSame(1, ContactMessage::count());
    }

    public function test_only_expired_messages_are_deleted_and_running_again_changes_nothing(): void
    {
        config(['retention.contact_message_months' => 6]);
        $this->message('2026-06-30 09:00:00');
        $kept = $this->message('2026-07-01 00:00:00');

        $this->artisan('retention:prune --dry-run')->expectsOutputToContain('1 contact message(s) would be deleted')->assertSuccessful();
        $this->assertSame(2, ContactMessage::count());

        $this->artisan('retention:prune')->expectsOutputToContain('1 contact message(s) deleted')->assertSuccessful();
        $this->artisan('retention:prune')->expectsOutputToContain('0 contact message(s) deleted')->assertSuccessful();
        $this->assertSame([$kept->id], ContactMessage::pluck('id')->all());
        $this->assertSame(1, ActivityLog::where('subject', 'retention')->count());
    }

    public function test_expired_events_and_totals_go_and_recent_ones_stay(): void
    {
        $this->event('2025-06-15', (string) Str::uuid(), null);
        $this->event('2026-12-30', (string) Str::uuid(), null);
        Days::mark('2024-06-01');
        Days::mark('2026-12-30');

        $this->artisan('retention:prune')->assertSuccessful();
        $this->assertSame(['2026-12-30'], DB::table('analytics_events')->pluck('day')->all());
        $this->assertSame(['2025-06-15', '2026-12-30'], DB::table('analytics_daily')->orderBy('day')->pluck('day')->all());
    }

    public function test_without_a_period_statistics_are_kept_and_collection_is_refused(): void
    {
        config(['retention.analytics_detail_months' => null, 'retention.analytics_aggregate_months' => null]);
        $this->event('2015-01-01', (string) Str::uuid(), null);

        $this->artisan('retention:prune')->assertSuccessful();
        $this->assertSame(1, DB::table('analytics_events')->count());
        $this->assertStringContainsString('retention', implode(' ', Collection::blockers()));
    }

    public function test_one_visitor_can_be_erased_and_their_days_are_recalculated(): void
    {
        $visitor = (string) Str::uuid();
        [$theirs, $other] = [(string) Str::uuid(), (string) Str::uuid()];
        $this->event('2026-12-20', $theirs, $visitor);
        $this->event('2026-12-20', $theirs, null);
        $this->event('2026-12-20', $other, (string) Str::uuid());
        Days::save('2026-12-20', Days::total(Days::sessions('2026-12-20')));

        $this->artisan('analytics:erase-visitor')
            ->expectsQuestion('Visitor or visit identifier', $visitor)
            ->expectsOutputToContain('2 event(s) deleted, 1 daily total(s) recalculated.')
            ->assertSuccessful();

        $this->assertSame([$other], DB::table('analytics_events')->pluck('session_id')->all());
        $data = json_decode(DB::table('analytics_daily')->where('day', '2026-12-20')->value('data'), true);
        $this->assertSame(1, $data['sessions']);
        $this->assertStringNotContainsString($visitor, ActivityLog::pluck('label')->implode(' '));
        $this->assertLessThan('2026-12-20', Calendar::detailFrom());
    }

    public function test_erasing_needs_a_real_identifier(): void
    {
        $this->artisan('analytics:erase-visitor')->expectsQuestion('Visitor or visit identifier', "x' or 1=1")->assertFailed();
    }

    public function test_the_purge_is_scheduled_daily(): void
    {
        $commands = collect(app(Schedule::class)->events())->map(fn ($e) => $e->command.' '.$e->expression)->implode("\n");
        $this->assertMatchesRegularExpression('/retention:prune.*45 0 \* \* \*/', $commands);
    }
}
