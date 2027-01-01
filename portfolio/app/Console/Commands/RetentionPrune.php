<?php

namespace App\Console\Commands;

use App\Services\Retention;
use Illuminate\Console\Command;

class RetentionPrune extends Command
{
    protected $signature = 'retention:prune {--dry-run : Only count what would be deleted}';

    protected $description = 'Delete statistics and contact messages that have passed their retention period';

    public function handle(Retention $retention): int
    {
        $dryRun = (bool) $this->option('dry-run');
        $done = $retention->prune($dryRun);
        $verb = $dryRun ? 'would be deleted' : 'deleted';

        foreach (['events' => 'detailed event(s)', 'days' => 'daily total(s)', 'messages' => 'contact message(s)'] as $key => $what) {
            $this->info($done[$key] === null ? ucfirst($what).': no retention period set, all kept.' : "{$done[$key]} $what $verb.");
        }

        return self::SUCCESS;
    }
}
