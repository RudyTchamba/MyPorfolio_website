<?php

namespace App\Http\Controllers\Public;

use App\Content\Resources;
use App\Http\Controllers\Controller;
use App\Models;
use App\Models\Media;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;

class FileController extends Controller
{
    public function media(Media $media, string $file)
    {
        abort_unless($media->is_public || Auth::check(), 404);
        $path = $media->directory()."/$file";
        abort_unless(Storage::exists($path), 404);

        $headers = [
            'Cache-Control' => $media->is_public ? 'public, max-age=86400' : 'private, no-store',
            'Content-Type' => $file === 'file.pdf' ? 'application/pdf' : 'image/webp',
            'X-Content-Type-Options' => 'nosniff',
        ];
        if ($file === 'file.pdf') {
            $headers['Content-Disposition'] = 'inline; filename="'.addslashes(pathinfo($media->original_name, PATHINFO_FILENAME)).'.pdf"';
        }

        return Storage::response($path, null, $headers);
    }

    public function sitemap()
    {
        $settings = Models\Setting::current();
        $visible = fn (string $key) => $settings->sections[$key]['visible'] ?? true;
        $paths = ['/'];
        foreach (Resources::SECTIONS as $section) {
            if ($visible($section)) {
                $paths[] = "/$section";
            }
        }
        foreach (['projects' => [Models\Project::class, 'projects', '/projects'], 'research' => [Models\ResearchItem::class, 'research', '/research'],
            'organisations' => [Models\Organisation::class, 'research', '/research/at'], 'certifications' => [Models\Certification::class, 'certifications', '/certifications']] as [$model, $section, $prefix]) {
            if (! $visible($section)) {
                continue;
            }
            foreach ($model::query()->live()->get() as $row) {
                $paths[] = "$prefix/{$row->published['slug']}";
            }
        }
        foreach (Models\Page::whereNull('system')->where('status', 'published')->get() as $page) {
            $paths[] = '/'.$page->published['slug'];
        }
        if ($settings->french_enabled) {
            $paths = [...$paths, ...array_map(fn ($p) => $p === '/' ? '/fr' : "/fr$p", $paths)];
        }
        $xml = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
        foreach ($paths as $path) {
            $xml .= '<url><loc>'.e(url($path)).'</loc></url>';
        }

        return response($xml.'</urlset>', 200, ['Content-Type' => 'application/xml']);
    }

    public function robots()
    {
        return response("User-agent: *\nDisallow: /admin\n\nSitemap: ".url('/sitemap.xml')."\n", 200, ['Content-Type' => 'text/plain']);
    }
}
