<?php

namespace App\Analytics;

use Illuminate\Support\Facades\DB;

/** Which page an address is. Parameters, fragments and the language prefix are dropped. */
final class Paths
{
    private const SECTIONS = ['about', 'projects', 'research', 'experience', 'education', 'certifications', 'achievements', 'contact'];

    public static function normalise(string $path): ?string
    {
        $path = (string) parse_url($path, PHP_URL_PATH);
        $path = preg_replace('#^/fr(?=/|$)#', '', $path) ?: '/';
        if ($path !== '/') {
            $path = rtrim($path, '/');
        }
        if (strlen($path) > 200 || ! preg_match('#^/([a-z0-9]+(-[a-z0-9]+)*(/[a-z0-9]+(-[a-z0-9]+)*){0,2})?$#', $path)) {
            return null;
        }

        return preg_match('#^/(admin|api|media)(/|$)#', $path) ? null : $path;
    }

    public static function section(string $path): string
    {
        $first = explode('/', ltrim($path, '/'))[0];

        return $first === '' ? 'home' : (in_array($first, self::SECTIONS, true) ? $first : 'other');
    }

    /** A single project or research entry, as opposed to a section's own page. */
    public static function entry(string $path): ?string
    {
        return preg_match('#^/(projects|research)/[a-z0-9-]+$#', $path, $m) ? $m[1] : null;
    }

    /**
     * The pages the site has now, whether or not anyone opened them.
     *
     * @return array<string, array{title: string, section: string, detail: bool}>
     */
    public static function catalogue(): array
    {
        $sections = json_decode((string) DB::table('settings')->value('sections'), true) ?: [];
        $pages = ['/' => ['title' => 'Home', 'section' => 'home', 'detail' => false]];
        foreach (self::SECTIONS as $key) {
            if ($sections[$key]['visible'] ?? true) {
                $pages["/$key"] = ['title' => ucfirst($key), 'section' => $key, 'detail' => false];
            }
        }
        foreach (['projects' => ['projects', 'title'], 'research' => ['research_items', 'short_title']] as $section => [$table, $label]) {
            if (! isset($pages["/$section"])) {
                continue;
            }
            foreach (DB::table($table)->where('status', 'published')->whereNotNull('published')->orderBy('position')->orderBy('id')->pluck('published') as $json) {
                $snapshot = json_decode($json, true);
                $title = $snapshot[$label]['en'] ?? $snapshot['title']['en'] ?? $snapshot['slug'];
                $pages["/$section/{$snapshot['slug']}"] = ['title' => $title, 'section' => $section, 'detail' => true];
            }
        }

        if (isset($pages['/certifications'])) {
            foreach (DB::table('certifications')->where('status', 'published')->whereNotNull('published')->pluck('published') as $json) {
                $snapshot = json_decode($json, true);
                $pages["/certifications/{$snapshot['slug']}"] = ['title' => $snapshot['official_name'], 'section' => 'certifications', 'detail' => true];
            }
        }
        if (isset($pages['/research'])) {
            foreach (DB::table('organisations')->where('status', 'published')->whereNotNull('published')->pluck('published') as $json) {
                $snapshot = json_decode($json, true);
                $pages["/research/at/{$snapshot['slug']}"] = ['title' => $snapshot['name'], 'section' => 'research', 'detail' => true];
            }
        }
        foreach (DB::table('pages')->whereNull('system')->where('status', 'published')->whereNotNull('published')->pluck('published') as $json) {
            $snapshot = json_decode($json, true);
            $pages["/{$snapshot['slug']}"] = ['title' => $snapshot['title']['en'] ?? $snapshot['slug'], 'section' => 'other', 'detail' => false];
        }

        return $pages;
    }
}
