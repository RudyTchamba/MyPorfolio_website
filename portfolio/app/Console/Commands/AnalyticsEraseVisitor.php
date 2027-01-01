<?php

namespace App\Console\Commands;

use App\Analytics\Erasure;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

class AnalyticsEraseVisitor extends Command
{
    protected $signature = 'analytics:erase-visitor';

    protected $description = 'Delete the statistics recorded for one visitor or visit identifier, on request';

    public function handle(Erasure $erasure): int
    {
        // Asked rather than passed as an argument, so it stays out of the shell history and process list.
        $id = strtolower(trim((string) $this->secret('Visitor or visit identifier')));
        if (! Str::isUuid($id)) {
            $this->error('That is not an identifier (expected a UUID).');

            return self::FAILURE;
        }
        $done = $erasure->erase($id);
        $this->info($done['events']
            ? "{$done['events']} event(s) deleted, {$done['days']} daily total(s) recalculated."
            : 'No event is recorded under that identifier.');

        return self::SUCCESS;
    }
}
