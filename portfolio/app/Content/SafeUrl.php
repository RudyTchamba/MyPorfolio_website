<?php

namespace App\Content;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/** Allows web, mail and site-relative links. Blocks javascript:, data: and protocol-relative URLs. */
final class SafeUrl implements ValidationRule
{
    public static function passes(string $url): bool
    {
        return (bool) preg_match('#^(https?://[^\s]+|mailto:[^\s]+|/(?![/\\\\])[^\s]*)$#i', $url);
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || ! self::passes($value)) {
            $fail('Use an address starting with https://, mailto: or /.');
        }
    }
}
