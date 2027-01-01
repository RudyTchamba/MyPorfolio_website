<?php

namespace App\Services;

use App\Content\Fields;
use App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

/**
 * Loads database/seeders/content.php. A record that already exists is never changed, so running it
 * again cannot undo dashboard work. With `replaceInitial`, the first seed of the application (only when
 * nothing has been edited since) is completed and the entries the CV contradicts are taken offline.
 */
final class ContentImporter
{
    private array $data;

    private array $photos = [];

    private bool $replace = false;

    /** @var array<string, int> */
    private array $added = [];

    public function __construct(private Publisher $publisher, private MediaLibrary $library) {}

    /** True when the dashboard has never been used to change anything. */
    public function untouched(): bool
    {
        return Models\ActivityLog::query()->whereNotIn('action', ['signed in'])->doesntExist();
    }

    /** @return array<string, int> records added, by kind */
    public function import(bool $replaceInitial = false): array
    {
        $this->data = require database_path('seeders/content.php');
        $untouched = $this->untouched();
        $replace = $this->replace = $replaceInitial && $untouched;

        DB::transaction(function () use ($replace) {
            $log = Models\ActivityLog::query()->max('id') ?? 0;
            $this->run($replace);
            // Imported content is a starting point, not the owner's editorial history.
            Models\ActivityLog::query()->where('id', '>', $log)->delete();
        });
        $this->library->syncVisibility();

        return $this->added;
    }

    private function run(bool $replace): void
    {
        $skills = $this->skills($replace);
        $projects = $this->projects($skills, $replace);
        $organisations = $this->organisations();
        $research = $this->research($organisations, $skills);

        foreach ($this->data['outputs'] as $o) {
            $this->record(Models\Publication::class, ['title->en' => $o['title']['en']], [
                'research_item_id' => $research[$o['research'] ?? ''] ?? null,
            ] + array_diff_key($o, ['research' => 1]));
        }
        foreach ($this->data['education'] as $e) {
            $this->record(Models\Education::class, ['institution' => $e['institution'], 'start_date' => $e['start_date']],
                ['research_item_id' => $research[$e['research'] ?? ''] ?? null] + array_diff_key($e, ['research' => 1]));
        }
        foreach ($this->data['experiences'] as $e) {
            $this->record(Models\Experience::class, ['organisation' => $e['organisation'], 'start_date' => $e['start_date']], [
                'skill_ids' => $this->ids($skills, $e['skills'] ?? []),
                'research_item_id' => $research[$e['research'] ?? ''] ?? null,
                'project_id' => $projects[$e['project'] ?? ''] ?? null,
            ] + array_diff_key($e, ['research' => 1, 'project' => 1, 'skills' => 1]));
        }
        foreach ($this->data['achievements'] as $a) {
            $this->record(Models\Achievement::class, ['title->en' => $a['title']['en']], $a);
        }
        foreach ($this->data['certifications'] as $c) {
            $this->record(Models\Certification::class, ['slug' => $c['slug']], $c + ['completion_confirmed' => true]);
        }
        foreach ($this->data['involvements'] as $i) {
            $this->record(Models\Involvement::class, ['what->en' => $i['what']['en']], $i);
        }
        foreach ($this->data['story'] as $c) {
            $this->record(Models\StoryChapter::class, ['title->en' => $c['title']['en']],
                ['image_id' => $this->photo($c['photo'])] + array_diff_key($c, ['photo' => 1, 'draft' => 1]), empty($c['draft']));
        }
        $this->links();
        $this->pillars($projects, $replace);
        $this->singletons($replace);
        $this->navigation($replace);
        if ($replace) {
            $this->retireInitialSeed();
        }
    }

    /** Creates the record when none matches, and publishes it unless it is a draft. */
    private function record(string $model, array $match, array $values, bool $publish = true): int
    {
        $definition = $model::definition();
        $item = $model::query()->where($match)->first();
        // A never-published draft of the first seed is completed by the imported record of the same name.
        $completes = $item && $this->replace && $publish && $definition['publishable'] && $item->status === 'draft' && $item->published === null;
        if ($item && ! $completes) {
            return $item->id;
        }
        if (! $item) {
            $item = new $model;
            $item->position = (int) $model::max('position') + 1;
        }
        $item->write(Fields::clean($definition['fields'], $values));
        $this->added[$definition['title']] = ($this->added[$definition['title']] ?? 0) + 1;
        if ($publish && $definition['publishable']) {
            $this->publisher->publish($item->refresh());
        }

        return $item->id;
    }

    private function ids(array $map, array $names): array
    {
        return array_values(array_filter(array_map(fn ($name) => $map[$name] ?? null, $names)));
    }

    private function photo(string $name): string
    {
        return $this->photos[$name] ??= (function () use ($name) {
            $existing = Models\Media::where('original_name', "$name.webp")->first();
            if ($existing) {
                return $existing->id;
            }
            [$alt, $caption, $focus, $cutout] = $this->data['photos'][$name];
            $media = $this->library->store(database_path("seeders/assets/photos/$name.webp"), "$name.webp", ['en' => $alt]);
            $media->update(['caption' => ['en' => $caption], 'focus' => $focus, 'cutout' => $cutout]);
            $this->added['Photographs'] = ($this->added['Photographs'] ?? 0) + 1;

            return $media->id;
        })();
    }

    private function skills(bool $replace): array
    {
        if ($replace) {
            // The old list mixed tools the CV no longer names: they stay, outside the toolbox.
            Models\Skill::query()->update(['skill_category_id' => null]);
        }
        $map = [];
        foreach ($this->data['skills'] as $slug => [$name, $pillar, $list]) {
            $category = $this->record(Models\SkillCategory::class, ['slug' => $slug], ['slug' => $slug, 'name' => $name, 'pillar' => $pillar]);
            foreach ($list as $skill => [$kind, $logo]) {
                $map[$skill] = $this->skill($skill, $kind, $logo, $category, $replace);
            }
        }
        foreach ($this->data['other_skills'] as $skill => [$kind, $logo]) {
            $map[$skill] = $this->skill($skill, $kind, $logo, null, $replace);
        }

        return $map;
    }

    private function skill(string $name, string $kind, string $logo, ?int $category, bool $replace): int
    {
        $found = Models\Skill::query()->whereRaw('lower(name) = ?', [mb_strtolower($name)])->first();
        if (! $found) {
            return $this->record(Models\Skill::class, ['name' => $name], ['name' => $name, 'kind' => $kind, 'logo_key' => $logo, 'skill_category_id' => $category, 'visible' => true]);
        }
        if ($replace) {
            $found->update(['name' => $name, 'kind' => $kind, 'logo_key' => $logo, 'skill_category_id' => $category]);
        }

        return $found->id;
    }

    private function projects(array $skills, bool $replace): array
    {
        $map = [];
        // Old entries move behind the ones the CV names.
        if ($replace) {
            Models\Project::query()->increment('position', 100);
        }
        foreach ($this->data['projects'] as $i => $p) {
            $map[$p['slug']] = $this->record(Models\Project::class, ['slug' => $p['slug']], ['skill_ids' => $this->ids($skills, $p['skills'] ?? [])] + array_diff_key($p, ['skills' => 1]));
            if ($replace) {
                Models\Project::whereKey($map[$p['slug']])->update(['position' => $i]);
            }
        }

        return $map;
    }

    private function organisations(): array
    {
        $map = [];
        foreach ($this->data['organisations'] as $o) {
            // Partners are linked once every organisation exists.
            $map[$o['slug']] = $this->record(Models\Organisation::class, ['slug' => $o['slug']], ['affiliated' => $o['affiliated'] ?? true] + array_diff_key($o, ['partners' => 1]));
        }
        foreach ($this->data['organisations'] as $o) {
            $item = Models\Organisation::find($map[$o['slug']]);
            if (! empty($o['partners']) && $item->partners()->doesntExist()) {
                $item->partners()->sync(collect($this->ids($map, $o['partners']))->mapWithKeys(fn ($id, $i) => [$id => ['position' => $i]])->all());
                $this->publisher->publish($item->refresh());
            }
        }

        return $map;
    }

    private function research(array $organisations, array $skills): array
    {
        $people = [];
        foreach ($this->data['people'] as $p) {
            $people[$p['name']] = $this->record(Models\Person::class, ['name' => $p['name']], $p);
        }
        $map = [];
        foreach ($this->data['research'] as $r) {
            $map[$r['slug']] = $this->record(Models\ResearchItem::class, ['slug' => $r['slug']], [
                'organisation_ids' => $this->ids($organisations, $r['organisations'] ?? []),
                'skill_ids' => $this->ids($skills, $r['skills'] ?? []),
                'people' => array_map(fn ($p) => ['person_id' => $people[$p[0]], 'role' => $p[1]], $r['people'] ?? []),
                'image_id' => isset($r['image']) ? $this->photo($r['image']) : null,
            ] + array_diff_key($r, ['organisations' => 1, 'skills' => 1, 'people' => 1, 'image' => 1]));
        }

        return $map;
    }

    private function links(): void
    {
        foreach ($this->data['social'] as $link) {
            $found = Models\SocialLink::where('url', $link['url'])->first();
            if (! $found) {
                $this->record(Models\SocialLink::class, ['url' => $link['url']], $link + ['visible' => true]);
            } elseif ($found->kind === 'other') {
                $found->update(['kind' => $link['kind']]);
            }
        }
    }

    private function pillars(array $projects, bool $replace): void
    {
        foreach (Fields::PILLARS as $position => $key) {
            $d = $this->data['pillars'][$key];
            $pillar = Models\Pillar::firstOrNew(['key' => $key]);
            if ($pillar->exists && ! $replace && $pillar->photo_id) {
                continue;
            }
            $category = isset($d['feature_category']) ? Models\SkillCategory::where('slug', $d['feature_category'])->value('id') : null;
            $pillar->fill([
                'position' => $position,
                'photo_id' => $this->photo($d['photo']),
                'feature_project_id' => $projects[$d['feature_project'] ?? ''] ?? null,
                'feature_skill_category_id' => $category,
                'feature_url' => $d['feature_url'] ?? null,
                'visible' => true,
            ] + array_diff_key($d, array_flip(['photo', 'feature_project', 'feature_category', 'feature_url'])))->save();
        }
    }

    /** Fills what is empty; with `replace`, also rewrites what the first seed had written. */
    private function fill(Model $record, array $values, bool $replace): void
    {
        foreach ($values as $key => $value) {
            if ($replace || in_array($record->getAttribute($key), [null, '', []], true)) {
                $record->setAttribute($key, $value);
            }
        }
        $record->save();
    }

    private function singletons(bool $replace): void
    {
        $profile = $this->data['profile'];
        $photo = $this->photo($profile['photo']);
        unset($profile['photo']);
        $this->fill(Models\Profile::current(), $profile + ['photo_id' => $photo], $replace);

        $settings = $this->data['settings'];
        $record = Models\Setting::current();
        $sections = $record->sections ?? [];
        foreach ($settings['sections'] as $key => $section) {
            if ($replace || empty($sections[$key]['title'])) {
                $sections[$key] = $section + ['visible' => $sections[$key]['visible'] ?? true];
            }
        }
        $gallery = array_map(fn ($name) => $this->photo($name), $this->data['gallery']);
        $record->sections = $sections;
        $this->fill($record, [
            'site_name' => $settings['site_name'],
            'seo_description' => $settings['seo_description'],
            'copy' => $this->data['copy'],
            'about_gallery' => $gallery,
        ], $replace);
    }

    private function navigation(bool $replace): void
    {
        foreach ($this->data['navigation'] as $position => [$en, $fr, $route, $footer]) {
            $found = Models\NavigationItem::where(['type' => 'route', 'route' => $route])->first();
            if (! $found) {
                $this->record(Models\NavigationItem::class, ['type' => 'route', 'route' => $route], ['label' => ['en' => $en, 'fr' => $fr], 'type' => 'route', 'route' => $route, 'visible' => true, 'in_header' => true, 'in_footer' => $footer]);
                $found = Models\NavigationItem::where(['type' => 'route', 'route' => $route])->first();
            }
            if ($replace) {
                $found->update(['position' => $position, 'in_footer' => $footer]);
            }
        }
    }

    /**
     * The first seed held entries the CV does not confirm or now states differently. They are not
     * deleted: they return to drafts, where the owner can check them.
     */
    private function retireInitialSeed(): void
    {
        $old = [
            [Models\Project::class, ['slug' => 'fmsb-university-management-system']],
            [Models\ResearchItem::class, ['slug' => 'cost-sensitive-logistic-regression']],
            [Models\Experience::class, ['organisation' => 'MIT-Service-Sarl']],
            [Models\Education::class, ['institution' => 'Université de Yaoundé I', 'start_date' => '2025']],
            [Models\Achievement::class, ['title->en' => 'Third place, ITU AI for Good Sandbox Hackathon UAE']],
        ];
        foreach ($old as [$model, $match]) {
            if ($item = $model::query()->where($match)->where('status', 'published')->first()) {
                $this->publisher->unpublish($item);
            }
        }
        // Drafts of the first seed that duplicate an imported record are only kept when they add something.
        Models\Education::query()->where('institution', 'Université de Yaoundé I')->where('status', 'draft')->update(['position' => 100]);
        Models\Experience::query()->where('status', 'draft')->update(['position' => 100]);
    }
}
