<?php

namespace App\Content;

use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/** Page-builder blocks. A block is data only: no HTML or script can be stored. */
final class Blocks
{
    public static function all(): array
    {
        $f = fn (...$a) => Fields::make(...$a);
        $t = fn (...$a) => Fields::tr(...$a);
        $heading = $t('heading', 'Heading');
        $image = fn (string $name, string $label) => $f($name, $label, 'media', ['kind' => 'image']);

        return [
            'hero' => ['label' => 'Page opening', 'fields' => [
                $t('title', 'Headline', 'text', ['required' => true]),
                $t('text', 'Introduction', 'textarea'),
                $image('media_id', 'Image'),
                $t('button_label', 'Button label'),
                $f('button_url', 'Button link', 'url'),
            ]],
            'pillars' => ['label' => 'Three pillars', 'fields' => [$heading]],
            'richText' => ['label' => 'Text', 'fields' => [$heading, $t('body', 'Text', 'markdown')]],
            'image' => ['label' => 'Image', 'fields' => [$image('media_id', 'Image'), $t('caption', 'Caption')]],
            'gallery' => ['label' => 'Image gallery', 'fields' => [$heading, $f('media_ids', 'Images', 'mediaList')]],
            'video' => ['label' => 'Video', 'fields' => [
                $f('url', 'YouTube or Vimeo address', 'url', ['required' => true]),
                $t('title', 'Title', 'text', ['required' => true]),
            ]],
            'projects' => ['label' => 'Project showcase', 'fields' => [
                $heading,
                $f('mode', 'Show', 'select', ['options' => Fields::options(['featured' => 'Featured projects', 'latest' => 'First in dashboard order', 'selected' => 'Chosen projects'])]),
                $f('project_ids', 'Chosen projects', 'relationList', ['source' => 'projects', 'showIf' => ['mode', 'selected']]),
                $f('limit', 'Maximum', 'number', ['min' => 1, 'max' => 12, 'default' => 3]),
            ]],
            'timeline' => ['label' => 'Timeline', 'fields' => [
                $heading,
                $f('source', 'Entries from', 'select', ['options' => Fields::options(['manual', 'experience', 'education', 'achievements'])]),
                $f('limit', 'Maximum', 'number', ['min' => 1, 'max' => 30, 'default' => 6]),
                $f('items', 'Entries', 'list', ['item' => 'entry', 'showIf' => ['source', 'manual'], 'fields' => [
                    $f('date', 'Date or period'),
                    $t('title', 'Title', 'text', ['required' => true]),
                    $f('place', 'Place'),
                    $t('text', 'Description', 'textarea'),
                ]]),
            ]],
            'quote' => ['label' => 'Quote', 'fields' => [$t('text', 'Quote', 'textarea', ['required' => true]), $f('attribution', 'Attribution')]],
            'cta' => ['label' => 'Call to action', 'fields' => [
                $t('title', 'Title', 'text', ['required' => true]),
                $t('text', 'Text', 'textarea'),
                $t('label', 'Button label'),
                $f('url', 'Button link', 'url'),
            ]],
            'skills' => ['label' => 'Skills and tools', 'fields' => [$heading]],
            'statistics' => ['label' => 'Figures (verified only)', 'fields' => [
                $heading,
                $f('items', 'Figures', 'list', ['item' => 'figure', 'max' => 8, 'fields' => [
                    $f('value', 'Value', 'text', ['required' => true, 'max' => 20]),
                    $t('label', 'Label', 'text', ['required' => true]),
                    $t('source', 'Source or note'),
                ]]),
            ]],
            'divider' => ['label' => 'Divider', 'fields' => [$t('label', 'Label')]],
            'columns' => ['label' => 'Columns', 'fields' => [
                $heading,
                $f('items', 'Columns', 'list', ['item' => 'column', 'max' => 4, 'fields' => [
                    $t('heading', 'Heading'),
                    $t('body', 'Text', 'markdown'),
                    $image('media_id', 'Image'),
                ]]),
            ]],
        ];
    }

    /** Options every block has. */
    public static function layoutFields(): array
    {
        return [
            Fields::make('tone', 'Background', 'select', ['options' => Fields::options(['plain', 'quiet', 'ink'])]),
            Fields::make('hide_on_mobile', 'Hide on small screens', 'boolean'),
        ];
    }

    /** Stored blocks without references to records that no longer exist. */
    public static function prune(array $blocks): array
    {
        $definitions = self::all();

        return array_map(function (array $block) use ($definitions) {
            $block['data'] = Fields::prune($definitions[$block['type']]['fields'] ?? [], $block['data']);

            return $block;
        }, $blocks);
    }

    /**
     * Validates and normalises a page's blocks.
     *
     * @return array<int, array{id: string, type: string, data: array}>
     */
    public static function parse(array $blocks): array
    {
        $definitions = self::all();
        $out = [];
        $errors = [];

        foreach (array_values($blocks) as $i => $block) {
            $type = $block['type'] ?? '';
            if (! isset($definitions[$type])) {
                $errors["blocks.$i.type"] = 'Unknown block type.';

                continue;
            }
            $fields = [...$definitions[$type]['fields'], ...self::layoutFields()];
            $data = Fields::prune($fields, is_array($block['data'] ?? null) ? $block['data'] : []);
            $validator = Validator::make($data, Fields::rules($fields), [], Fields::attributes($fields));

            if ($validator->fails()) {
                foreach ($validator->errors()->toArray() as $key => $messages) {
                    $errors["blocks.$i.data.$key"] = $messages[0];
                }

                continue;
            }

            $id = preg_match('/^[a-zA-Z0-9-]{1,40}$/', (string) ($block['id'] ?? '')) ? $block['id'] : (string) Str::uuid();
            $out[] = ['id' => $id, 'type' => $type, 'data' => Fields::clean($fields, $data)];
        }

        if (count($blocks) > 60) {
            $errors['blocks'] = 'A page can hold at most 60 blocks.';
        }
        if ($errors) {
            throw ValidationException::withMessages($errors);
        }

        return $out;
    }
}
