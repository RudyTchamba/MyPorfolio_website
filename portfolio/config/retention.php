<?php

/*
 * The ONE place where retention periods are set, in months. Services, commands, reports and the browser
 * tracker all read them from here. Every value is a proposal until the legal review (docs/analytics.md).
 *
 * A value that is not a whole number of at least 1 counts as "not set": nothing is deleted for it.
 */
$months = static function (string $variable, ?int $default): ?int {
    $value = env($variable);
    if ($value === null || $value === '') {
        return $default;
    }

    return filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]) ?: null;
};

return [
    // Events carrying pseudonymous identifiers, then the daily totals that carry none.
    'analytics_detail_months' => $months('ANALYTICS_DETAIL_MONTHS', 13),
    'analytics_aggregate_months' => $months('ANALYTICS_AGGREGATE_MONTHS', 24),

    // In the visitor's browser: the identifier, and the answer to the consent question.
    'visitor_id_months' => $months('ANALYTICS_VISITOR_MONTHS', 13),
    'consent_months' => $months('ANALYTICS_CONSENT_MONTHS', 6),

    // Contact messages, from the day they arrive. No default: none is deleted until a period is chosen.
    'contact_message_months' => $months('CONTACT_RETENTION_MONTHS', null),
];
