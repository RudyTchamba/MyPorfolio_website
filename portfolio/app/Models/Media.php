<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class Media extends Model
{
    use HasUuids;

    protected $table = 'media';

    protected $guarded = [];

    protected function casts(): array
    {
        return ['alt' => 'array', 'widths' => 'array', 'is_public' => 'boolean', 'caption' => 'array', 'cutout' => 'boolean'];
    }

    public function isImage(): bool
    {
        return str_starts_with($this->mime, 'image/');
    }

    public function directory(): string
    {
        return "media/{$this->id}";
    }

    public function url(?int $width = null): string
    {
        $file = $this->isImage() ? 'w'.($width ?? max($this->widths)).'.webp' : 'file.pdf';

        return "/media/{$this->id}/$file";
    }
}
