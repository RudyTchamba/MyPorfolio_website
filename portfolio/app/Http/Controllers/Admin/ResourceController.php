<?php

namespace App\Http\Controllers\Admin;

use App\Content\Fields;
use App\Content\FreeAddress;
use App\Content\Resources;
use App\Http\Controllers\Controller;
use App\Models;
use App\Models\ActivityLog;
use App\Models\Content;
use App\Services\MediaLibrary;
use App\Services\Publisher;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/** One list and one editor for every collection described in App\Content\Resources. */
class ResourceController extends Controller
{
    public function __construct(private Publisher $publisher, private MediaLibrary $media) {}

    public function index(string $resource)
    {
        $definition = Resources::get($resource);

        return Inertia::render('Admin/ResourceIndex', [
            'resource' => $this->describe($resource, $definition),
            'items' => $definition['model']::query()->ordered()->get()->map(fn (Content $item) => [
                'id' => $item->id,
                'label' => $item->displayName(),
                'status' => $definition['publishable'] ? $item->status : null,
                'changed' => $definition['publishable'] && $item->hasUnpublishedChanges(),
                'untranslated' => $this->untranslated($definition, $item),
                'columns' => collect($definition['columns'])->mapWithKeys(fn ($c) => [$c => $item->getAttribute($c)]),
            ]),
            'options' => $this->options($definition['fields']),
        ]);
    }

    public function create(string $resource)
    {
        $definition = $this->editable($resource);
        $defaults = [];
        foreach ($definition['fields'] as $field) {
            $defaults[$field['name']] = $field['default'] ?? null;
        }

        return $this->editor($resource, $definition, null, Fields::clean($definition['fields'], array_filter($defaults, fn ($v) => $v !== null)));
    }

    public function edit(string $resource, int $id)
    {
        $definition = Resources::get($resource);
        $item = $definition['model']::findOrFail($id);

        return $this->editor($resource, $definition, $item, $item->values());
    }

    public function store(Request $request, string $resource)
    {
        $definition = $this->editable($resource);
        $item = new $definition['model'];
        if (! empty($definition['prepend'])) {
            $item->position = 0;
        } else {
            $item->position = (int) $definition['model']::max('position') + 1;
        }
        DB::transaction(function () use ($request, $definition, $item) {
            $this->save($request, $definition, $item);
            if (! empty($definition['prepend'])) {
                $definition['model']::query()->whereKeyNot($item->id)->increment('position');
            }
        });
        ActivityLog::record('created', class_basename($item), $item->displayName());
        if (! $definition['publishable']) {
            $this->media->syncVisibility();
        }

        return redirect("/admin/content/$resource/{$item->id}")->with('status', $definition['publishable'] ? 'Created as a draft.' : 'Created.');
    }

    public function update(Request $request, string $resource, int $id)
    {
        $definition = Resources::get($resource);
        $item = $definition['model']::findOrFail($id);
        DB::transaction(fn () => $this->save($request, $definition, $item));
        ActivityLog::record('updated', class_basename($item), $item->displayName());
        if (! $definition['publishable']) {
            $this->media->syncVisibility();
        }

        return back()->with('status', $definition['publishable'] ? 'Draft saved.' : 'Saved.');
    }

    public function transition(string $resource, int $id, string $action)
    {
        $definition = Resources::get($resource);
        abort_unless($definition['publishable'], 404);
        $item = $definition['model']::findOrFail($id);
        match ($action) {
            'publish' => $this->publisher->publish($item),
            'unpublish' => $this->publisher->unpublish($item),
            'archive' => $this->publisher->archive($item),
            'revert' => $this->publisher->revert($item),
        };

        return back()->with('status', ['publish' => 'Published.', 'unpublish' => 'Unpublished.', 'archive' => 'Archived.', 'revert' => 'Draft changes discarded.'][$action]);
    }

    /** One action on several records. What cannot be done is reported, the rest is done. */
    public function bulk(Request $request, string $resource)
    {
        $definition = Resources::get($resource);
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:200'], 'ids.*' => ['integer'],
            'action' => ['required', Rule::in(['publish', 'unpublish', 'archive', 'delete'])],
        ]);
        abort_if($data['action'] !== 'delete' && ! $definition['publishable'], 404);
        abort_if($data['action'] === 'delete' && ! empty($definition['fixed']), 404);

        $done = 0;
        $refused = [];
        foreach ($definition['model']::query()->whereKey($data['ids'])->get() as $item) {
            try {
                if ($data['action'] === 'delete') {
                    ActivityLog::record('deleted', class_basename($item), $item->displayName());
                    $item->delete();
                } else {
                    $this->publisher->{$data['action']}($item);
                }
                $done++;
            } catch (ValidationException $e) {
                $refused[] = $item->displayName().': '.collect($e->errors())->flatten()->first();
            }
        }
        $this->media->syncVisibility();
        $verb = ['publish' => 'published', 'unpublish' => 'unpublished', 'archive' => 'archived', 'delete' => 'deleted'][$data['action']];
        $back = back()->with('status', "$done ".($done === 1 ? 'record' : 'records')." $verb.");

        return $refused ? $back->withErrors(['bulk' => implode(' · ', $refused)]) : $back;
    }

    public function destroy(string $resource, int $id)
    {
        $definition = $this->editable($resource);
        $item = $definition['model']::findOrFail($id);
        ActivityLog::record('deleted', class_basename($item), $item->displayName());
        $item->delete();
        $this->media->syncVisibility();

        return redirect("/admin/content/$resource")->with('status', 'Deleted.');
    }

    public function reorder(Request $request, string $resource)
    {
        $definition = Resources::get($resource);
        abort_unless($definition['orderable'], 404);
        $ids = $request->validate(['ids' => ['required', 'array'], 'ids.*' => ['integer']])['ids'];
        DB::transaction(function () use ($definition, $ids) {
            foreach (array_values($ids) as $position => $id) {
                $definition['model']::whereKey($id)->update(['position' => $position]);
            }
        });

        return back()->with('status', 'Order saved.');
    }

    private function save(Request $request, array $definition, Content $item): void
    {
        $fields = $definition['fields'];
        $input = (array) $request->input('values', []);
        // A slug left empty (or absent, for reference records) is made from the name.
        if (collect($fields)->contains('name', 'slug') && trim((string) ($input['slug'] ?? '')) === '') {
            $source = $input[$definition['label']] ?? '';
            $input['slug'] = Str::limit(Str::slug(is_array($source) ? ($source['en'] ?? '') : $source), 70, '') ?: Str::lower(Str::random(8));
        }
        $rules = Fields::rules($fields);
        if (isset($rules['slug'])) {
            $rules['slug'][] = Rule::unique($item->getTable(), 'slug')->ignore($item->id);
            if ($definition['publishable']) {
                $rules['slug'][] = new FreeAddress($item);
            }
        }
        Validator::make($input, $rules, [], Fields::attributes($fields))->validate();
        if (isset($input['parent_id']) && (int) $input['parent_id'] === $item->id) {
            throw ValidationException::withMessages(['parent_id' => 'A record cannot be placed under itself.']);
        }
        $item->write(Fields::clean($fields, $input));
    }

    private function editable(string $resource): array
    {
        $definition = Resources::get($resource);
        abort_if(! empty($definition['fixed']), 404);

        return $definition;
    }

    private function editor(string $resource, array $definition, ?Content $item, array $values)
    {
        return Inertia::render('Admin/ResourceEdit', [
            'resource' => $this->describe($resource, $definition),
            'item' => $item ? [
                'id' => $item->id,
                'label' => $item->displayName(),
                'status' => $definition['publishable'] ? $item->status : null,
                'changed' => $definition['publishable'] && $item->hasUnpublishedChanges(),
                'url' => isset($definition['path']) && $item->status === 'published' ? "/{$definition['path']}/{$item->published['slug']}" : null,
            ] : null,
            'values' => $values,
            'options' => $this->options($definition['fields']),
        ]);
    }

    private function describe(string $key, array $definition): array
    {
        return ['key' => $key, 'fixed' => ! empty($definition['fixed'])]
            + collect($definition)->only(['title', 'singular', 'publishable', 'orderable', 'note', 'columns', 'fields'])->all();
    }

    private function untranslated(array $definition, Content $item): bool
    {
        foreach ($definition['fields'] as $field) {
            $value = empty($field['localized']) ? null : $item->getAttribute($field['name']);
            if (! empty($value['en']) && empty($value['fr'])) {
                return true;
            }
        }

        return false;
    }

    /** Choices for the relation fields of a form, including those nested in lists. */
    public static function options(array $fields): array
    {
        $sources = [];
        $walk = function (array $fields) use (&$walk, &$sources) {
            foreach ($fields as $field) {
                if (isset($field['source'])) {
                    $sources[$field['source']] = true;
                }
                if (isset($field['fields'])) {
                    $walk($field['fields']);
                }
            }
        };
        $walk($fields);

        $models = [
            'skills' => Models\Skill::class, 'skill_categories' => Models\SkillCategory::class,
            'project_categories' => Models\ProjectCategory::class, 'research_items' => Models\ResearchItem::class,
            'projects' => Models\Project::class, 'pages' => Models\Page::class,
            'organisations' => Models\Organisation::class, 'people' => Models\Person::class,
            'navigation_items' => Models\NavigationItem::class,
        ];

        return collect(array_keys($sources))->mapWithKeys(fn ($source) => [
            $source => $models[$source]::query()->orderBy('id')->get()->map(fn ($row) => [
                'value' => $row->id,
                'label' => $row instanceof Content ? $row->displayName() : ($row->title['en'] ?? $row->slug),
            ]),
        ])->all();
    }
}
