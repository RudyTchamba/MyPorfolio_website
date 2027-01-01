<?php

namespace App\Models;

use App\Content\Fields;
use App\Content\Resources;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/** Base for everything edited through the generic dashboard screens. */
abstract class Content extends Model
{
    public const RESOURCE = '';

    protected $guarded = [];

    protected function casts(): array
    {
        $casts = ['published' => 'array', 'published_at' => 'datetime'];
        foreach (Resources::get(static::RESOURCE)['fields'] as $field) {
            if (isset($field['pivot'])) {
                continue;
            }
            if (! empty($field['localized']) || in_array($field['type'], ['list', 'pillars', 'mediaList'], true)) {
                $casts[$field['name']] = 'array';
            } elseif ($field['type'] === 'boolean') {
                $casts[$field['name']] = 'boolean';
            }
        }

        return $casts;
    }

    public static function definition(): array
    {
        return Resources::get(static::RESOURCE);
    }

    /** The declared field values of the working copy. */
    public function values(): array
    {
        $values = [];
        foreach (static::definition()['fields'] as $field) {
            $values[$field['name']] = isset($field['pivot'])
                ? $this->related($field)
                : $this->getAttribute($field['name']);
        }

        return $values;
    }

    /** Ids in their saved order; for a list with extra columns, one row per link. */
    private function related(array $field): array
    {
        $relation = $this->{$field['pivot']}();
        $rows = $this->exists ? $relation->orderByPivot('position')->get() : collect();

        if ($field['type'] === 'relationList') {
            return $rows->modelKeys();
        }

        return $rows->map(function ($row) use ($field) {
            $out = [];
            foreach ($field['fields'] as $sub) {
                $out[$sub['name']] = $sub['name'] === $field['key'] ? $row->getKey()
                    : (! empty($sub['localized']) ? (json_decode($row->pivot->{$sub['name']} ?? '[]', true) ?: []) : $row->pivot->{$sub['name']});
            }

            return $out;
        })->all();
    }

    /** Saves cleaned field values. Keys that are not declared fields never reach this method. */
    public function write(array $values): void
    {
        $links = [];
        foreach (static::definition()['fields'] as $field) {
            if (isset($field['pivot']) && array_key_exists($field['name'], $values)) {
                $links[] = [$field, $values[$field['name']] ?? []];
                unset($values[$field['name']]);
            }
        }
        $this->fill($values)->save();

        foreach ($links as [$field, $rows]) {
            $sync = [];
            foreach (array_values($rows) as $position => $row) {
                if ($field['type'] === 'relationList') {
                    $sync[$row] = ['position' => $position];

                    continue;
                }
                $extra = ['position' => $position];
                foreach ($field['fields'] as $sub) {
                    if ($sub['name'] !== $field['key']) {
                        $extra[$sub['name']] = is_array($row[$sub['name']] ?? null) ? json_encode($row[$sub['name']]) : ($row[$sub['name']] ?? null);
                    }
                }
                $sync[$row[$field['key']]] = $extra;
            }
            // A record is never linked to itself.
            unset($sync[($field['source'] ?? null) === $this->getTable() ? $this->getKey() : 0]);
            $this->{$field['pivot']}()->sync($sync);
        }
    }

    public function hasUnpublishedChanges(): bool
    {
        if ($this->published === null) {
            return false;
        }
        $values = $this->values();

        // jsonb does not keep key order, so compare loosely rather than by identity. A record deleted
        // since publishing is not an edit the owner made.
        return $this->published != $values && $this->restorable() != $values;
    }

    /** The published snapshot, ready to be written back over the working copy. */
    public function restorable(): array
    {
        return Fields::prune(static::definition()['fields'], $this->published);
    }

    public function scopeLive(Builder $query): void
    {
        $query->where('status', 'published')->whereNotNull('published');
    }

    public function scopeOrdered(Builder $query): void
    {
        $query->orderBy('position')->orderBy('id');
    }

    public function displayName(): string
    {
        $value = $this->getAttribute(static::definition()['label']);

        return is_array($value) ? ($value['en'] ?? $value['fr'] ?? '—') : (string) $value;
    }
}
