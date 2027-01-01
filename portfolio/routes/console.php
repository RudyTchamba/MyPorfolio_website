<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Audience figures: daily totals. Then deletion of everything past its period in config/retention.php.
Schedule::command('analytics:aggregate')->dailyAt('00:15')->timezone('Africa/Douala');
Schedule::command('retention:prune')->dailyAt('00:45')->timezone('Africa/Douala');

// Rate limits are keyed by a hash of the visitor's address; expired entries are not left behind.
Schedule::call(fn () => DB::table(config('cache.stores.database.table', 'cache'))->where('expiration', '<', now()->timestamp)->delete())
    ->name('cache:prune-expired')->daily();
