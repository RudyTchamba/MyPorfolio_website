<?php

namespace App\Models;

use App\Content\Blocks;
use Illuminate\Database\Eloquent\Model;

class Page extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return ['title' => 'array', 'summary' => 'array', 'blocks' => 'array', 'seo_title' => 'array', 'seo_description' => 'array', 'published' => 'array', 'published_at' => 'datetime'];
    }

    public function values(): array
    {
        return ['slug' => $this->slug, 'title' => $this->title, 'summary' => $this->summary, 'blocks' => $this->blocks,
            'seo_title' => $this->seo_title ?? [], 'seo_description' => $this->seo_description ?? []];
    }

    public function hasUnpublishedChanges(): bool
    {
        if ($this->published === null) {
            return false;
        }
        $values = $this->values();
        // Snapshots taken before these fields existed have none, which is the same as empty.
        $empty = ['seo_title' => [], 'seo_description' => []];

        return $this->published + $empty != $values && $this->restorable() + $empty != $values;
    }

    /** The published snapshot, ready to be written back over the working copy. */
    public function restorable(): array
    {
        return ['blocks' => Blocks::prune($this->published['blocks'] ?? [])] + $this->published;
    }
}
