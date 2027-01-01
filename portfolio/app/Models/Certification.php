<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Certification extends Content
{
    public const RESOURCE = 'certifications';

    public function skills(): BelongsToMany
    {
        return $this->belongsToMany(Skill::class)->withPivot('position');
    }
}
