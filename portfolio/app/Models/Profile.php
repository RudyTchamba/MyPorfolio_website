<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Profile extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return ['headline' => 'array', 'positioning' => 'array', 'biography' => 'array', 'location' => 'array', 'show_email' => 'boolean', 'show_location' => 'boolean', 'summary' => 'array', 'availability' => 'array', 'motto' => 'array', 'strengths' => 'array', 'languages' => 'array', 'soft_skills' => 'array'];
    }

    public static function current(): self
    {
        return self::query()->firstOrCreate(['id' => 1])->refresh();
    }
}
