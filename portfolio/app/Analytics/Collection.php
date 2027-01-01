<?php

namespace App\Analytics;

use App\Services\LegalReview;
use Illuminate\Support\Facades\Auth;

/** Whether anything may be recorded at all. Every writer asks here first. */
final class Collection
{
    /** @return list<string> why collection is off; empty when it is on. */
    public static function blockers(): array
    {
        $why = [];
        if (! config('analytics.collection')) {
            $why[] = 'Collection is switched off (ANALYTICS_COLLECTION).';
        }
        if (! LegalReview::date(config('analytics.legal_review'))) {
            $why[] = 'The legal review has not been recorded (ANALYTICS_LEGAL_REVIEW).';
        }
        if (! config('retention.analytics_detail_months') || ! config('retention.analytics_aggregate_months')) {
            $why[] = 'A retention period is not a whole number of months (config/retention.php).';
        }
        if (! app()->isProduction() && ! config('analytics.allow_local')) {
            $why[] = 'Development and test traffic is excluded.';
        }

        return $why;
    }

    public static function active(): bool
    {
        return self::blockers() === [];
    }

    private static function days(string $period): int
    {
        return (int) floor((int) config("retention.$period") * 365 / 12);
    }

    /** What the public pages are told. The owner's own visits are never measured. */
    public static function publicFlags(): array
    {
        $request = request();

        return [
            'enabled' => self::active() && ! Auth::check() && ! $request->is('admin', 'admin/*'),
            // How long the browser keeps the identifier and the answer.
            'visitorDays' => self::days('visitor_id_months'),
            'choiceDays' => self::days('consent_months'),
        ];
    }

    /** For the dashboard, which says plainly when nothing is being recorded. */
    public static function status(): array
    {
        return ['active' => self::active(), 'blockers' => self::blockers(), 'reviewed' => LegalReview::date(config('analytics.legal_review'))];
    }
}
