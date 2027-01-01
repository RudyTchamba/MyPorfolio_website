<?php

namespace App\Http\Controllers\Admin;

use App\Content\Blocks;
use App\Content\Fields;
use App\Content\FreeAddress;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Page;
use App\Models\PageTemplate;
use App\Services\MediaLibrary;
use App\Services\Publisher;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

/** Custom pages and the two built-in ones (home, about), edited block by block. */
class PageController extends Controller
{
    /** Slugs that would collide with built-in addresses. */
    private const RESERVED = ['admin', 'fr', 'media', 'api', 'tools', 'home', 'about', 'projects', 'experience', 'education', 'research', 'certifications', 'achievements', 'contact', 'up', 'build', 'storage'];

    public function __construct(private Publisher $publisher, private MediaLibrary $media) {}

    public function index()
    {
        return Inertia::render('Admin/Pages', [
            'pages' => Page::whereNull('system')->orderBy('id')->get()->map(fn (Page $p) => [
                'id' => $p->id, 'title' => $p->title['en'] ?? $p->slug, 'slug' => $p->slug, 'system' => $p->system,
                'status' => $p->status, 'changed' => $p->hasUnpublishedChanges(),
            ]),
            'templates' => PageTemplate::orderBy('id')->get(['id', 'name', 'description']),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:80'],
            'slug' => $this->slugRules(),
            'template_id' => ['nullable', 'integer', 'exists:page_templates,id'],
        ]);
        $template = empty($data['template_id']) ? null : PageTemplate::find($data['template_id']);
        $page = Page::create([
            'title' => ['en' => $data['title']], 'slug' => $data['slug'], 'summary' => [],
            'blocks' => Blocks::parse($template?->blocks ?? []),
        ]);
        ActivityLog::record('created', 'Page', $data['title']);

        return redirect("/admin/pages/{$page->id}");
    }

    public function edit(Page $page)
    {
        $definitions = Blocks::all();
        $allFields = array_merge(...array_values(array_map(fn ($b) => $b['fields'], $definitions)));

        return Inertia::render('Admin/Builder', [
            'page' => [
                'id' => $page->id, 'system' => $page->system, 'status' => $page->status,
                'changed' => $page->hasUnpublishedChanges(),
                'url' => $page->status === 'published' ? $this->path($page->system, $page->published['slug']) : null,
            ] + $page->values(),
            'definitions' => collect($definitions)->map(fn ($d) => ['label' => $d['label'], 'fields' => [...$d['fields'], ...Blocks::layoutFields()]]),
            'options' => ResourceController::options($allFields),
        ]);
    }

    public function update(Request $request, Page $page)
    {
        $data = $request->validate([
            'title.en' => ['required', 'string', 'max:80'],
            'title.fr' => ['nullable', 'string', 'max:80'],
            'summary.en' => ['nullable', 'string', 'max:300'],
            'summary.fr' => ['nullable', 'string', 'max:300'],
            'seo_title.en' => ['nullable', 'string', 'max:80'],
            'seo_title.fr' => ['nullable', 'string', 'max:80'],
            'seo_description.en' => ['nullable', 'string', 'max:200'],
            'seo_description.fr' => ['nullable', 'string', 'max:200'],
            'slug' => $page->system ? ['nullable'] : $this->slugRules($page),
            'blocks' => ['present', 'array'],
        ]);
        $fields = [Fields::tr('title', 'Title'), Fields::tr('summary', 'Summary', 'textarea'), Fields::tr('seo_title', 'Search title'), Fields::tr('seo_description', 'Search description', 'textarea')];
        $page->update(Fields::clean($fields, $data) + [
            'slug' => $page->system ? $page->slug : $data['slug'],
            'blocks' => Blocks::parse($request->input('blocks', [])),
        ]);
        ActivityLog::record('updated', 'Page', $page->title['en']);

        return back()->with('status', 'Draft saved.');
    }

    public function transition(Page $page, string $action)
    {
        // Home cannot disappear: the site would have no front page.
        abort_if($page->system === 'home' && in_array($action, ['unpublish', 'archive'], true), 422);
        match ($action) {
            'publish' => $this->publisher->publish($page),
            'unpublish' => $this->publisher->unpublish($page),
            'archive' => $this->publisher->archive($page),
            'revert' => $this->publisher->revert($page),
        };

        return back()->with('status', ['publish' => 'Published.', 'unpublish' => 'Unpublished.', 'archive' => 'Archived.', 'revert' => 'Draft changes discarded.'][$action]);
    }

    public function destroy(Page $page)
    {
        abort_if($page->system !== null, 422);
        ActivityLog::record('deleted', 'Page', $page->title['en'] ?? $page->slug);
        $page->delete();
        $this->media->syncVisibility();

        return redirect('/admin/pages')->with('status', 'Deleted.');
    }

    public function saveTemplate(Request $request, Page $page)
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:80']]);
        PageTemplate::create(['name' => $data['name'], 'description' => 'Saved from '.($page->title['en'] ?? $page->slug), 'blocks' => $page->blocks]);

        return back()->with('status', 'Saved as a template.');
    }

    public function destroyTemplate(PageTemplate $template)
    {
        $template->delete();

        return back()->with('status', 'Template deleted.');
    }

    private function slugRules(?Page $page = null): array
    {
        return ['required', 'string', 'max:80', 'regex:/^[a-z0-9]+(-[a-z0-9]+)*$/', Rule::notIn(self::RESERVED), Rule::unique('pages', 'slug')->ignore($page?->id), new FreeAddress($page ?? new Page)];
    }

    private function path(?string $system, string $slug): string
    {
        return match ($system) {
            'home' => '/',
            'about' => '/about',
            default => "/$slug",
        };
    }
}
