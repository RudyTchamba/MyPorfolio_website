<?php

namespace App\Content;

use Illuminate\Support\Facades\DB;

/**
 * One description per editable field. It drives server validation, the dashboard forms and the
 * page blocks, so a field is declared once.
 */
final class Fields
{
    public const PILLARS = ['software', 'data', 'research'];

    /** A field saved through an Eloquent relation (with foreign keys) rather than in a column. */
    public static function pivot(string $name, string $label, string $relation, string $source, array $extra = []): array
    {
        return self::make($name, $label, 'relationList', ['pivot' => $relation, 'source' => $source] + $extra);
    }

    private const LIMITS = ['text' => 200, 'textarea' => 600, 'markdown' => 20000];

    public static function make(string $name, string $label, string $type = 'text', array $extra = []): array
    {
        return ['name' => $name, 'label' => $label, 'type' => $type] + $extra;
    }

    /** Localized field: stored as {en, fr}. */
    public static function tr(string $name, string $label, string $type = 'text', array $extra = []): array
    {
        return self::make($name, $label, $type, ['localized' => true] + $extra);
    }

    public static function options(array $values): array
    {
        $out = [];
        foreach ($values as $value => $label) {
            $out[] = is_int($value)
                ? ['value' => $label, 'label' => ucfirst(str_replace(['-', '_'], ' ', $label))]
                : ['value' => (string) $value, 'label' => $label];
        }

        return $out;
    }

    /** Laravel validation rules for a set of fields. */
    public static function rules(array $fields, string $prefix = ''): array
    {
        $rules = [];
        foreach ($fields as $field) {
            $key = $prefix.$field['name'];
            $required = ! empty($field['required']) ? 'required' : 'nullable';
            $max = $field['max'] ?? (self::LIMITS[$field['type']] ?? 200);

            switch ($field['type']) {
                case 'text':
                case 'textarea':
                case 'markdown':
                    if (! empty($field['localized'])) {
                        $rules[$key] = [! empty($field['required']) ? 'required' : 'nullable', 'array:en,fr'];
                        $rules["$key.en"] = [$required, 'string', "max:$max"];
                        $rules["$key.fr"] = ['nullable', 'string', "max:$max"];
                    } else {
                        $rules[$key] = [$required, 'string', "max:$max"];
                    }
                    break;
                case 'url':
                    $rules[$key] = [$required, 'string', 'max:500', new SafeUrl];
                    break;
                case 'email':
                    $rules[$key] = [$required, 'email', 'max:160'];
                    break;
                case 'date':
                    $rules[$key] = [$required, 'regex:/^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/'];
                    break;
                case 'slug':
                    $rules[$key] = ['required', 'string', 'max:80', 'regex:/^[a-z0-9]+(-[a-z0-9]+)*$/'];
                    break;
                case 'boolean':
                    $rules[$key] = ['boolean'];
                    break;
                case 'number':
                    $rules[$key] = ['nullable', 'integer', 'min:'.($field['min'] ?? 0), 'max:'.($field['max'] ?? 100000)];
                    break;
                case 'select':
                    $rules[$key] = ['nullable', 'in:'.implode(',', array_column($field['options'], 'value'))];
                    break;
                case 'media':
                    $mime = ($field['kind'] ?? 'image') === 'document' ? 'application/pdf' : 'image/webp';
                    $rules[$key] = ['nullable', 'uuid', "exists:media,id,mime,$mime"];
                    break;
                case 'mediaList':
                    $rules[$key] = ['nullable', 'array', 'max:40'];
                    $rules["$key.*"] = ['uuid', 'exists:media,id,mime,image/webp'];
                    break;
                case 'relation':
                    $rules[$key] = ['nullable', 'integer', 'exists:'.$field['source'].',id'];
                    break;
                case 'relationList':
                    $rules[$key] = ['nullable', 'array', 'max:60'];
                    $rules["$key.*"] = ['integer', 'exists:'.$field['source'].',id'];
                    break;
                case 'pillars':
                    $rules[$key] = ['nullable', 'array', 'max:3'];
                    $rules["$key.*"] = ['in:'.implode(',', self::PILLARS)];
                    break;
                case 'list':
                    $rules[$key] = ['nullable', 'array', 'max:'.($field['max'] ?? 30)];
                    $rules["$key.*"] = ['array'];
                    $rules += self::rules($field['fields'], "$key.*.");
                    break;
            }
        }

        return $rules;
    }

    /**
     * Keeps declared keys only and fills in defaults, so a client can never set a column that is
     * not a declared field.
     */
    public static function clean(array $fields, array $input): array
    {
        $out = [];
        foreach ($fields as $field) {
            $value = $input[$field['name']] ?? null;
            $out[$field['name']] = match ($field['type']) {
                'text', 'textarea', 'markdown' => ! empty($field['localized'])
                    ? array_filter(
                        ['en' => trim((string) ($value['en'] ?? '')), 'fr' => trim((string) ($value['fr'] ?? ''))],
                        fn ($v) => $v !== '',
                    )
                    : trim((string) $value),
                'boolean' => (bool) $value,
                'number' => (int) ($value ?? $field['default'] ?? 0),
                'select' => (string) ($value ?? $field['options'][0]['value']),
                'media', 'relation' => $value ?: null,
                'mediaList', 'relationList', 'pillars' => array_values(array_unique($value ?? [])),
                'list' => array_values(array_map(fn ($item) => self::clean($field['fields'], $item), $value ?? [])),
                default => trim((string) $value) ?: null,
            };
        }

        return $out;
    }

    /**
     * Drops references to records that have since been deleted, so that a published snapshot, a saved
     * template or an open builder stays usable. Anything that is not an id is left for validation.
     */
    public static function prune(array $fields, array $values): array
    {
        foreach ($fields as $field) {
            $name = $field['name'];
            $value = $values[$name] ?? null;
            if ($value === null) {
                continue;
            }
            $isId = fn ($id) => filter_var($id, FILTER_VALIDATE_INT) !== false;

            if ($field['type'] === 'relation' && $isId($value) && ! DB::table($field['source'])->where('id', $value)->exists()) {
                $values[$name] = null;
            } elseif ($field['type'] === 'relationList' && is_array($value)) {
                $found = DB::table($field['source'])->whereIn('id', array_filter($value, $isId))->pluck('id')->all();
                $values[$name] = array_values(array_filter($value, fn ($id) => ! $isId($id) || in_array((int) $id, $found, true)));
            } elseif ($field['type'] === 'list' && is_array($value)) {
                $values[$name] = array_map(fn ($item) => is_array($item) ? self::prune($field['fields'], $item) : $item, $value);
            }
        }

        return $values;
    }

    /** Dashboard labels for validation messages. */
    public static function attributes(array $fields): array
    {
        $out = [];
        foreach ($fields as $field) {
            $label = strtolower($field['label']);
            $out[$field['name']] = $label;
            $out[$field['name'].'.en'] = "English $label";
            $out[$field['name'].'.fr'] = "French $label";
        }

        return $out;
    }
}
