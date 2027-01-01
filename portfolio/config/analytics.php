<?php

/*
 * Audience measurement. Collection is OFF unless BOTH switches are set, and is refused outside
 * production unless explicitly allowed. See docs/analytics.md before turning anything on.
 */
return [
    'collection' => filter_var(env('ANALYTICS_COLLECTION', false), FILTER_VALIDATE_BOOL),

    // The date (YYYY-MM-DD) on which the legal conditions were checked and met. Empty: nothing is collected.
    'legal_review' => env('ANALYTICS_LEGAL_REVIEW'),

    // Development and test traffic is excluded unless this is set.
    'allow_local' => filter_var(env('ANALYTICS_ALLOW_LOCAL', false), FILTER_VALIDATE_BOOL),

    // Retention periods are in config/retention.php.

    'zone' => 'Africa/Douala',

    // Events accepted per minute from one address, and per day in all.
    'rate_per_minute' => 120,
    'events_per_day' => 20000,
];
