<?php

namespace App\Models;

use App\Content\Copy;
use App\Content\Resources;
use Illuminate\Database\Eloquent\Model;

class Setting extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return ['seo_description' => 'array', 'sections' => 'array', 'french_enabled' => 'boolean', 'copy' => 'array', 'home_sections' => 'array', 'about_gallery' => 'array', 'copyright' => 'array'];
    }

    public static function current(): self
    {
        return self::query()->firstOrCreate(['id' => 1])->refresh();
    }

    /** Flat form values: visible_x, title_x, intro_x live in the `sections` column. */
    public function values(): array
    {
        $values = $this->only(['site_name', 'seo_description', 'og_image_id', 'french_enabled', 'copyright']);
        foreach (Resources::SECTIONS as $section) {
            $stored = $this->sections[$section] ?? [];
            $values["visible_$section"] = $stored['visible'] ?? true;
            $values["title_$section"] = $stored['title'] ?? [];
            $values["intro_$section"] = $stored['intro'] ?? [];
            $values["seo_title_$section"] = $stored['seo_title'] ?? [];
            $values["seo_description_$section"] = $stored['seo_description'] ?? [];
        }

        return $values;
    }

    public function write(array $values): void
    {
        $sections = [];
        foreach (Resources::SECTIONS as $section) {
            $sections[$section] = [
                'visible' => $values["visible_$section"],
                'title' => $values["title_$section"],
                'intro' => $values["intro_$section"],
                'seo_title' => $values["seo_title_$section"],
                'seo_description' => $values["seo_description_$section"],
            ];
            unset($values["visible_$section"], $values["title_$section"], $values["intro_$section"], $values["seo_title_$section"], $values["seo_description_$section"]);
        }
        $this->fill($values + ['sections' => $sections])->save();
    }

    /** Flat values of the "page texts" screen: most live in `copy`, two have their own columns. */
    public function copyValues(): array
    {
        $values = $this->copy ?? [];
        foreach (Copy::fields() as $field) {
            if (str_ends_with($field['name'], '_url') || ! empty($field['localized'])) {
                $values[$field['name']] = Copy::value($this->copy ?? [], $field['name']);
            }
        }
        $values['home_sections'] = $this->home_sections ?: Copy::defaultSections();
        $values['about_gallery'] = $this->about_gallery ?? [];

        return $values;
    }

    public function writeCopy(array $values): void
    {
        $sections = $values['home_sections'];
        $gallery = $values['about_gallery'];
        unset($values['home_sections'], $values['about_gallery']);
        $this->update(['copy' => $values, 'home_sections' => $sections, 'about_gallery' => $gallery]);
    }
}
