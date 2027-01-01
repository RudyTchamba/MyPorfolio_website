<?php

namespace App\Http\Middleware;

use App\Analytics\Collection;
use App\Models;
use App\Services\Localizer;
use App\Services\PublicContent;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function share(Request $request): array
    {
        $admin = $request->is('admin', 'admin/*') && ! $request->is('admin/preview/*');

        return parent::share($request) + [
            'navMode' => fn () => self::navMode($request),
            'theme' => fn () => self::theme($request),
            'flash' => fn () => ['status' => $request->session()->get('status'), 'sent' => $request->session()->get('sent')],
            'site' => $admin ? null : fn () => $this->site($request),
            // Evaluated after the page props, so it sees every fallback used to build them.
            'untranslated' => fn () => app(Localizer::class)->fellBack,
            'analytics' => fn () => class_exists('App\\Analytics\\Collection') && ! $admin ? Collection::publicFlags() : ['enabled' => false, 'consentRequired' => true],
            'desk' => $admin && $request->user() ? fn () => ['unread' => Models\ContactMessage::whereNull('read_at')->count()] : null,
        ];
    }

    /** The preference cookie is written by the browser and is only ever one of two words. */
    public static function navMode(Request $request): string
    {
        return $request->cookie('nav_mode') === 'vertical' ? 'vertical' : 'horizontal';
    }

    public static function theme(Request $request): string
    {
        return in_array($request->cookie('theme'), ['light', 'dark'], true) ? $request->cookie('theme') : 'system';
    }

    private function site(Request $request): array
    {
        $l = app(Localizer::class);
        $content = app(PublicContent::class);
        $settings = $content->settings();
        $profile = $content->profile();
        $path = '/'.ltrim(preg_replace('#^fr(/|$)#', '', $request->path()), '/');
        $path = $path === '//' ? '/' : $path;
        $pages = Models\Page::where('status', 'published')->get()->keyBy('id');

        $items = Models\NavigationItem::query()->ordered()->where('visible', true)->get()->map(function ($item) use ($l, $content, $pages) {
            $entry = ['id' => $item->id, 'parent' => $item->parent_id, 'header' => $item->in_header, 'footer' => $item->in_footer, 'label' => $l->text($item->label)];
            if ($item->type === 'external') {
                return $item->url ? $entry + ['url' => $item->url, 'key' => 'external', 'external' => true] : null;
            }
            if ($item->type === 'page') {
                $page = $pages->get($item->page_id);

                return $page ? $entry + ['url' => $l->path('/'.$page->published['slug']), 'key' => 'page', 'external' => false] : null;
            }
            $key = $item->route;
            $target = $key === 'home' ? '/' : "/$key";

            return $content->reachable($target) ? $entry + ['url' => $l->path($target), 'key' => $key, 'external' => false] : null;
        })->filter()->values();

        $link = fn (array $i) => Arr::only($i, ['label', 'url', 'key', 'external']);
        $nav = $items->where('header', true)->whereNull('parent')->values()
            ->map(fn ($i) => $link($i) + ['children' => $items->where('parent', $i['id'])->values()->map($link)->all()]);

        $alternate = null;
        if ($settings->french_enabled && ! $request->is('admin/*')) {
            $query = $request->getQueryString() ? '?'.$request->getQueryString() : '';
            $alternate = ($l->locale === 'fr' ? $path : ($path === '/' ? '/fr' : "/fr$path")).$query;
        }

        $documents = $content->documents();
        $name = $profile->name;

        return [
            'name' => $settings->site_name,
            'person' => $name,
            'mark' => $profile->brand_mark ?: mb_strtoupper(collect(explode(' ', $name))->map(fn ($w) => mb_substr($w, 0, 1))->take(2)->implode('')),
            'locale' => $l->locale,
            'alternate' => $alternate,
            'origin' => url('/'),
            'path' => $path,
            'home' => $l->path('/'),
            'nav' => $nav,
            'footer' => $items->where('footer', true)->values()->map($link),
            'copyright' => $l->text($settings->copyright ?? []),
            'socials' => Models\SocialLink::query()->ordered()->where('visible', true)->get(['label', 'url', 'kind']),
            'email' => $profile->show_email ? $profile->email : null,
            'location' => $profile->show_location ? $l->text($profile->location) : '',
            'photo' => $content->image($profile->photo_id),
            'documents' => $documents,
            'privacyUrl' => ($privacy = $pages->first(fn ($p) => ($p->published['slug'] ?? null) === 'privacy')) ? $l->path('/'.$privacy->published['slug']) : null,
            'preview' => $request->is('admin/preview/*'),
        ];
    }
}
