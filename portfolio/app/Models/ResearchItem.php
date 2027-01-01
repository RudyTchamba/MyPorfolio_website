<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class ResearchItem extends Content
{
    public const RESOURCE = 'research';

    public function organisations(): BelongsToMany
    {
        return $this->belongsToMany(Organisation::class, 'research_organisation', 'research_item_id', 'organisation_id')->withPivot('position');
    }

    public function people(): BelongsToMany
    {
        return $this->belongsToMany(Person::class, 'research_person', 'research_item_id', 'person_id')->withPivot('position', 'role');
    }

    public function skills(): BelongsToMany
    {
        return $this->belongsToMany(Skill::class, 'research_skill', 'research_item_id', 'skill_id')->withPivot('position');
    }
}
