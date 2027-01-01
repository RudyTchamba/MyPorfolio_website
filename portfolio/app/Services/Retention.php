<?php

namespace App\Services;

use App\Analytics\Maintenance;
use App\Models\ActivityLog;
use App\Models\ContactMessage;

/** Deletes what has outlived its period in config/retention.php. Safe to run any number of times. */
final class Retention
{
    public function __construct(private Maintenance $analytics) {}

    /**
     * @return array{events: ?int, days: ?int, messages: ?int} how many were deleted, or would be in a dry
     *                                                         run. Null: no period is set, so all is kept.
     */
    public function prune(bool $dryRun = false): array
    {
        $done = $this->analytics->prune($dryRun) + ['messages' => $this->messages($dryRun)];

        if (! $dryRun && array_sum($done) > 0) {
            ActivityLog::record('deleted', 'retention', sprintf(
                '%d event(s), %d daily total(s), %d message(s) past their retention period',
                $done['events'], $done['days'], $done['messages'],
            ));
        }

        return $done;
    }

    private function messages(bool $dryRun): ?int
    {
        $months = config('retention.contact_message_months');
        if (! $months) {
            return null;
        }
        $expired = ContactMessage::where('created_at', '<', now()->subMonthsNoOverflow($months));

        return $dryRun ? $expired->count() : $expired->delete();
    }
}
