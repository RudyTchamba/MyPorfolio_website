<?php

namespace App\Http\Controllers\Admin;

use App\Content\Resources;
use App\Http\Controllers\Controller;
use App\Http\Controllers\Public\SiteController;
use App\Models\Page;
use App\Services\PublicContent;

/** Renders the real public page with the working copy of one item substituted in. */
class PreviewController extends Controller
{
    public function page(PublicContent $content, Page $page)
    {
        // The preview pane loads alongside other requests; it must not use up their one-time messages.
        request()->session()->reflash();
        $content->preview($page);
        $site = app(SiteController::class);

        return match ($page->system) {
            'home' => $site->home(),
            'about' => $site->about(),
            default => $site->renderPage($page),
        };
    }

    public function item(PublicContent $content, string $resource, int $id)
    {
        request()->session()->reflash();
        $definition = Resources::get($resource);
        abort_unless($definition['publishable'], 404);
        $item = $definition['model']::findOrFail($id);
        $content->preview($item);
        $site = app(SiteController::class);
        if (request()->query('view') === 'list' && in_array($resource, ['projects', 'certifications'], true)) {
            return $resource === 'projects' ? $site->projects() : $site->certifications();
        }

        return match ($resource) {
            'projects' => $site->project(request(), $item->slug),
            'certifications' => $site->certification($item->slug),
            'research' => $site->researchItem($item->slug),
            'organisations' => $site->affiliation($item->slug),
            'publications' => $site->research(),
            'experiences' => $site->experience(),
            'education' => $site->education(),
            'achievements' => $site->achievements(),
            'involvements', 'story-chapters' => $site->about(),
            'documents' => $site->contact(),
        };
    }
}
