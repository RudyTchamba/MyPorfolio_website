<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Models;
use App\Services\ContactInbox;
use App\Services\Localizer;
use App\Services\PublicContent;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** Public pages. The preview controller calls the same methods, so a preview is the real page. */
class SiteController extends Controller
{
    public function __construct(private PublicContent $content, private Localizer $l) {}

    public function home(): Response
    {
        return $this->render('Public/Home', ['home' => $this->content->home()], '', $this->l->text($this->content->profile()->positioning));
    }

    public function about(): Response
    {
        $this->open('about');
        $about = $this->content->about();

        return $this->render('Public/About', ['about' => $about], $about['heading'], $about['summary'], seo: $about['seo']);
    }

    public function projects(): Response
    {
        $section = $this->open('projects');

        return $this->render('Public/Projects', $section + [
            'projects' => $this->content->projects()->all(),
            'pillars' => $this->content->pillars(),
            'cta' => $this->content->closing(),
        ], $section['heading'], $section['intro'], seo: $section['seo']);
    }

    public function project(Request $request, string $slug): mixed
    {
        $this->open('projects');
        $project = $this->content->project($slug);
        if (! $project) {
            return $this->moved('projects', Models\Project::class, $slug, '/projects');
        }

        return $this->render('Public/Project', [
            'project' => $project,
            'next' => $this->content->nextProject($slug),
            'pillars' => $this->content->pillars(),
        ], $project['title'], $project['summary'], $project['cover']['src'] ?? null, $project['seo']);
    }

    public function experience(): Response
    {
        $this->open('experience');
        $page = $this->content->experiencePage();

        return $this->render('Public/Experience', ['page' => $page], $page['heading'], $page['intro'], seo: $page['seo']);
    }

    public function education(): Response
    {
        $this->open('education');
        $page = $this->content->educationPage();

        return $this->render('Public/Education', ['page' => $page], $page['heading'], $page['intro'], seo: $page['seo']);
    }

    public function research(): Response
    {
        $this->open('research');
        $page = $this->content->researchPage();

        return $this->render('Public/Research', ['page' => $page], $page['heading'], $page['intro'], seo: $page['seo']);
    }

    public function researchItem(string $slug): mixed
    {
        $this->open('research');
        $entry = $this->content->research()->firstWhere('slug', $slug);
        if (! $entry) {
            return $this->moved('research', Models\ResearchItem::class, $slug, '/research');
        }

        return $this->render('Public/ResearchItem', [
            'entry' => $entry,
            'next' => $this->content->nextResearch($slug),
            'cta' => $this->content->closing(),
        ], $entry['title'], $entry['summary'], $entry['image']['src'] ?? null, $entry['seo']);
    }

    public function affiliation(string $slug): Response
    {
        $this->open('research');
        $place = $this->content->affiliation($slug) ?? abort(404);

        return $this->render('Public/Affiliation', $place + ['cta' => $this->content->closing()], $place['organisation']['name'], $place['organisation']['relation']);
    }

    public function certifications(): Response
    {
        $section = $this->open('certifications');

        return $this->render('Public/Certifications', $section + [
            'certifications' => $this->content->certifications()->all(),
            'cta' => $this->content->closing(),
        ], $section['heading'], $section['intro'], seo: $section['seo']);
    }

    public function certification(string $slug): mixed
    {
        $this->open('certifications');
        $certification = $this->content->certifications()->firstWhere('slug', $slug);
        if (! $certification) {
            return $this->moved('certifications', Models\Certification::class, $slug, '/certifications');
        }

        return $this->render('Public/Certification', ['certification' => $certification], $certification['name'], $certification['description'], $certification['image']['src'] ?? null, $certification['seo']);
    }

    public function achievements(): Response
    {
        $section = $this->open('achievements');

        return $this->render('Public/Achievements', $section + [
            'achievements' => $this->content->achievements()->all(),
            'community' => $this->content->about()['community'],
            'cta' => $this->content->closing(),
        ], $section['heading'], $section['intro'], seo: $section['seo']);
    }

    public function contact(): Response
    {
        $section = $this->open('contact');

        return $this->render('Public/Contact', $section + ['formOpen' => ContactInbox::isOpen()], $section['heading'], $section['intro'], seo: $section['seo']);
    }

    public function send(Request $request, ContactInbox $inbox)
    {
        $this->open('contact');

        return $inbox->receive($request);
    }

    public function custom(string $slug): mixed
    {
        // The published address, not the working one: saving a new draft slug must not take the page down.
        $page = Models\Page::whereNull('system')->where('status', 'published')->where('published->slug', $slug)->first();
        if (! $page) {
            return $this->moved('pages', Models\Page::class, $slug, '');
        }

        return $this->renderPage($page);
    }

    public function renderPage(Models\Page $page): Response
    {
        $data = $this->content->page($page) ?? abort(404);
        $seo = ['title' => $this->l->text($page->published['seo_title'] ?? []), 'description' => $this->l->text($page->published['seo_description'] ?? [])];

        return $this->render('Public/Page', ['page' => $data], $data['title'], $data['summary'], seo: $seo);
    }

    /** Heading and introduction of a built-in page, or 404 when the owner has hidden it. */
    private function open(string $key): array
    {
        $section = $this->content->section($key);
        if (! $this->content->reachable("/$key") && ! request()->is('admin/*')) {
            abort(404);
        }

        return $section;
    }

    /** An address that used to be public sends the visitor to the current one. */
    private function moved(string $resource, string $model, string $slug, string $prefix): mixed
    {
        $redirect = Models\SlugRedirect::where(['resource' => $resource, 'old_slug' => $slug])->first();
        $record = $redirect ? $model::query()->where('status', 'published')->find($redirect->record_id) : null;
        abort_unless($record, 404);

        return redirect($this->l->path("$prefix/{$record->published['slug']}"), 301);
    }

    private function render(string $component, array $props, string $title, string $description = '', ?string $image = null, array $seo = []): Response
    {
        $settings = $this->content->settings();

        return Inertia::render($component, $props + [
            'meta' => [
                'title' => ($seo['title'] ?? '') ?: $title,
                'description' => ($seo['description'] ?? '') ?: ($description ?: $this->l->text($settings->seo_description)),
                'image' => $image ?? $this->content->image($settings->og_image_id)['src'] ?? null,
            ],
        ]);
    }
}
