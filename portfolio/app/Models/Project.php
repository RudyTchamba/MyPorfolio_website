<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Project extends Content
{
    public const RESOURCE = 'projects';

    public function skills(): BelongsToMany
    {
        return $this->belongsToMany(Skill::class)->withPivot('position');
    }
}
