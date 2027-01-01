<?php

namespace App\Console\Commands;

use App\Services\ContentImporter;
use Illuminate\Console\Command;

class ImportContentCommand extends Command
{
    protected $signature = 'portfolio:import-content {--replace-initial : Also update the first seed, only if nothing was edited since}';

    protected $description = 'Add the initial content that is missing. Existing records are never overwritten.';

    public function handle(ContentImporter $importer): int
    {
        if ($this->option('replace-initial') && ! $importer->untouched()) {
            $this->warn('Content has been edited in the dashboard: existing records are left as they are.');
        }
        $added = $importer->import((bool) $this->option('replace-initial'));
        foreach ($added as $kind => $count) {
            $this->line("  $kind: $count added");
        }
        $this->info($added ? 'Done.' : 'Nothing was missing.');

        return self::SUCCESS;
    }
}
