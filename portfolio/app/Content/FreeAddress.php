<?php

namespace App\Content;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Database\Eloquent\Model;

/**
 * An address belongs to a record while its draft or its published copy uses it. The unique index only
 * covers drafts, so this rule covers the published copies.
 */
final class FreeAddress implements ValidationRule
{
    public function __construct(private Model $item) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $taken = $this->item->newQuery()
            ->when($this->item->getKey(), fn ($query, $id) => $query->whereKeyNot($id))
            ->where('published->slug', (string) $value)
            ->exists();

        if ($taken) {
            $fail('The published version of another entry still uses this address. Publish that entry under its new address, or unpublish it, first.');
        }
    }
}
