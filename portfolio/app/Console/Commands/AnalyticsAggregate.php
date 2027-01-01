<?php

namespace App\Console\Commands;

use App\Analytics\Maintenance;
use Illuminate\Console\Command;

class AnalyticsAggregate extends Command
{
    protected $signature = 'analytics:aggregate';

    protected $description = 'Mark measured days and compute their totals';

    public function handle(Maintenance $maintenance): int
    {
        $this->info($maintenance->aggregate().' day(s) computed.');

        return self::SUCCESS;
    }
}
