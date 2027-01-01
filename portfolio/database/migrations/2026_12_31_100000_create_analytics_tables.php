<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        /*
         * Pseudonymous events, kept for the detail retention period only. There is deliberately no
         * column for a network address or a full user-agent string.
         */
        Schema::create('analytics_events', function (Blueprint $t) {
            $t->id();
            $t->uuid('event_id')->unique();
            $t->string('name', 20);
            $t->string('element', 32)->nullable();
            $t->timestampTz('occurred_at');
            $t->timestampTz('received_at');
            // Day and hour, in Africa/Douala, at which the session began: a session is counted there.
            $t->date('day');
            $t->unsignedSmallInteger('hour');
            $t->uuid('session_id');
            $t->uuid('visitor_id')->nullable();
            $t->string('path', 200)->nullable();
            $t->unsignedSmallInteger('seconds')->nullable();
            $t->string('device', 8);
            $t->string('browser', 12);
            $t->string('os', 12);
            $t->string('source', 10);
            $t->string('referrer_host', 120)->nullable();

            $t->index(['day', 'name']);
            $t->index(['session_id', 'id']);
            $t->index(['visitor_id', 'day']);
            $t->index('occurred_at');
        });

        // One row per day on which measurement was running. `data` is that day's totals, or null while
        // they still have to be computed from the events.
        Schema::create('analytics_daily', function (Blueprint $t) {
            $t->date('day')->primary();
            $t->jsonb('data')->nullable();
            $t->timestampTz('computed_at')->nullable();
        });

        Schema::create('analytics_state', function (Blueprint $t) {
            $t->string('key', 40)->primary();
            $t->string('value', 120);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('analytics_state');
        Schema::dropIfExists('analytics_daily');
        Schema::dropIfExists('analytics_events');
    }
};
