<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class AdminCommand extends Command
{
    protected $signature = 'portfolio:admin {--email= : Administrator email}';

    protected $description = 'Create the single administrator, or replace their email and password';

    public function handle(): int
    {
        $existing = User::first();
        $email = $this->option('email') ?: $this->ask('Administrator email', $existing?->email);
        // PORTFOLIO_ADMIN_PASSWORD allows unattended setup (tests). Otherwise the prompt hides input.
        $password = getenv('PORTFOLIO_ADMIN_PASSWORD') ?: null;
        if ($password === null) {
            $password = (string) $this->secret('Password (at least 12 characters)');
            if ($password !== (string) $this->secret('Repeat the password')) {
                $this->error('The passwords do not match.');

                return self::FAILURE;
            }
        }

        $validator = Validator::make(compact('email', 'password'), [
            'email' => ['required', 'email', 'max:160'],
            'password' => ['required', 'string', 'min:12', 'max:200'],
        ]);
        if ($validator->fails()) {
            $this->error($validator->errors()->first());

            return self::FAILURE;
        }

        $user = $existing ?? new User;
        $user->fill(['name' => 'Administrator', 'email' => $email, 'password' => $password])->save();
        // Signs every existing session out.
        DB::table('sessions')->delete();
        $this->info($existing ? 'Administrator updated.' : 'Administrator created.');

        return self::SUCCESS;
    }
}
