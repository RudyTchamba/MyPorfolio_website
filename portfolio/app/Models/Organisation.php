<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Organisation extends Content
{
    public const RESOURCE = 'organisations';

    public function partners(): BelongsToMany
    {
        return $this->belongsToMany(Organisation::class, 'organisation_partner', 'organisation_id', 'partner_id')->withPivot('position');
    }
}
