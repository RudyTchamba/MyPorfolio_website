<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Experience extends Content
{
    public const RESOURCE = 'experiences';

    public function skills(): BelongsToMany
    {
        return $this->belongsToMany(Skill::class)->withPivot('position');
    }
}
