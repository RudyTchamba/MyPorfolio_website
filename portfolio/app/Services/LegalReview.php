<?php

namespace App\Services;

/** A legal review recorded in the environment: a real date, not in the future (Africa/Douala). */
final class LegalReview
{
    public static function date(mixed $value): ?string
    {
        $value = (string) $value;
        if (! preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $value, $m) || ! checkdate((int) $m[2], (int) $m[3], (int) $m[1])) {
            return null;
        }

        return $value <= now('Africa/Douala')->toDateString() ? $value : null;
    }
}
