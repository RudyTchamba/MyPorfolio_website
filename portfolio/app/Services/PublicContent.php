<?php

namespace App\Services;

use App\Content\Copy;
use App\Content\Fields;
use App\Content\Resources;
use App\Models;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

/**
 * Everything a public page shows, as plain arrays (the contracts in docs/data-contracts.md). It reads
 * published snapshots only; the single exception is an item handed to preview(), which the
 * authenticated preview routes use. Nothing here knows how a page is drawn.
 */
final class PublicContent
{
    /** @var array<string, Models\Content|Models\Page> */
    private array $drafts = [];

    private ?Collection $media = null;

    private array $cache = [];

    public function __construct(private Localizer $l) {}

    public function preview(Models\Content|Models\Page $item): void
    {
        $this->drafts[$item::class.':'.$item->getKey()] = $item;
    }

    // ---- Shared readers ----

    public function settings(): Models\Setting
    {
        return $this->cache['settings'] ??= Models\Setting::current();
    }

    public function profile(): Models\Profile
    {
        return $this->cache['profile'] ??= Models\Profile::current();
    }

    private function copy(string $key): string
    {
        return $this->l->text(Copy::value($this->settings()->copy ?? [], $key));
    }

    /** False when an internal address leads to a hidden page. */
    public function reachable(string $url): bool
    {
        if (! str_starts_with($url, '/')) {
            return true;
        }
        $segment = explode('/', ltrim(preg_replace('#^/fr(?=/|$)#', '', (string) parse_url($url, PHP_URL_PATH)), '/'))[0];

        if (in_array($segment, Resources::SECTIONS, true)) {
            return $this->settings()->sections[$segment]['visible'] ?? true;
        }

        return true;
    }

    /** A link as the pages use it, or null when it leads nowhere public. */
    private function link(?string $url): ?string
    {
        return $url && $this->reachable($url) ? $this->l->path($url) : null;
    }

    private function external(?string $url): bool
    {
        return $url !== null && ! str_starts_with($url, '/');
    }

    /** @return Collection<int, array> published field values, in dashboard order */
    private function rows(string $model): Collection
    {
        return $this->cache[$model] ??= $model::query()->ordered()->get()
            ->map(function ($row) use ($model) {
                $draft = $this->drafts["$model:{$row->id}"] ?? null;
                if ($draft) {
                    return ['id' => $row->id] + $draft->values();
                }

                return $row->status === 'published' && $row->published ? ['id' => $row->id] + $row->published : null;
            })
            ->filter()->values();
    }

    private function row(string $model, ?int $id): ?array
    {
        return $id ? $this->rows($model)->firstWhere('id', $id) : null;
    }

    /** Texts of a repeated field: [{text: {en, fr}}] → strings. */
    private function lines(?array $items): array
    {
        return array_values(array_filter(array_map(fn ($i) => $this->l->text($i['text'] ?? []), $items ?? [])));
    }

    private function links(?array $items): array
    {
        return array_map(fn ($i) => ['label' => $this->l->text($i['label'] ?? []), 'url' => $i['url']], $items ?? []);
    }

    private function sections(array $row, array $keys): array
    {
        $out = [];
        foreach ($keys as $key) {
            if ($html = $this->l->html($row[$key] ?? [])) {
                $out[] = ['key' => $key, 'html' => $html];
            }
        }

        return $out;
    }

    public function image(?string $id): ?array
    {
        $media = $id ? $this->media($id) : null;
        if (! $media?->isImage()) {
            return null;
        }

        return [
            'src' => $media->url(),
            'srcset' => collect($media->widths)->map(fn ($w) => $media->url($w)." {$w}w")->implode(', '),
            'width' => $media->width,
            'height' => $media->height,
            'alt' => $this->l->text($media->alt ?? []),
            'caption' => $this->l->text($media->caption ?? []),
            'focus' => $media->focus ?: '50% 30%',
            'cut' => (bool) $media->cutout,
        ];
    }

    private function images(?array $ids): array
    {
        return array_values(array_filter(array_map(fn ($id) => $this->image($id), $ids ?? [])));
    }

    public function file(?string $id): ?string
    {
        return $id ? $this->media($id)?->url() : null;
    }

    private function media(string $id): ?Models\Media
    {
        $this->media ??= Models\Media::all()->keyBy('id');

        return $this->media->get($id);
    }

    // ---- Dates, written in the page's language ----

    private function date(?string $value): string
    {
        if (! $value) {
            return '';
        }
        $parts = explode('-', $value);
        if (count($parts) === 1) {
            return $value;
        }

        return Carbon::create((int) $parts[0], (int) $parts[1], 1)->locale($this->l->locale)->isoFormat('MMM YYYY');
    }

    private function period(?string $start, ?string $end, bool $current = false): string
    {
        $from = $this->date($start);
        $to = $this->date($end);
        if ($from === '') {
            return $to;
        }
        if ($current && $to === '') {
            return ($this->l->locale === 'fr' ? 'Depuis ' : 'Since ').$from;
        }

        return $to === '' || $to === $from ? $from : "$from – $to";
    }

    // ---- Skills ----

    private function skills(): Collection
    {
        return $this->cache['skills'] ??= Models\Skill::query()->ordered()->where('visible', true)->get()->keyBy('id');
    }

    private function tool(Models\Skill $skill): array
    {
        $key = (string) $skill->logo_key;
        $glyph = str_starts_with($key, 'glyph:') ? substr($key, 6) : null;
        $logo = $skill->logo_id ? $this->image($skill->logo_id)['src'] ?? null : null;

        return [
            'name' => $skill->name,
            'logos' => $logo ? [$logo] : ($key !== '' && ! $glyph ? array_map(fn ($file) => "/tools/$file", explode(',', $key)) : []),
            'glyph' => $glyph,
            'description' => $this->l->text($skill->description ?? []),
            'url' => $skill->url,
        ];
    }

    private function tools(?array $ids): array
    {
        return collect($ids ?? [])->map(fn ($id) => $this->skills()->get($id))->filter()->map(fn ($s) => $this->tool($s))->values()->all();
    }

    public function toolbox(): array
    {
        return Models\SkillCategory::query()->ordered()->get()
            ->map(fn ($c) => [
                'group' => $this->l->text($c->name),
                'pillar' => $c->pillar ?: null,
                'items' => $this->skills()->where('skill_category_id', $c->id)->map(fn ($s) => $this->tool($s))->values()->all(),
            ])
            ->filter(fn ($g) => $g['items'] !== [])->values()->all();
    }

    // ---- Projects ----

    public function projects(): Collection
    {
        return $this->rows(Models\Project::class)->map(fn ($p) => $this->projectCard($p));
    }

    private function projectCard(array $p): array
    {
        $types = ['software' => ['Software', 'Logiciel'], 'research' => ['Research', 'Recherche'], 'ai-data' => ['AI & data science', 'IA et données'], 'hackathon' => ['Hackathon', 'Hackathon'], 'open-source' => ['Open source', 'Open source']];
        $type = $types[$p['type']] ?? [$p['type'], $p['type']];

        return [
            'slug' => $p['slug'],
            'url' => $this->l->path("/projects/{$p['slug']}"),
            'title' => $this->l->text($p['title']),
            'summary' => $this->l->text($p['summary'] ?? []),
            'typeLabel' => $this->l->text($p['type_label'] ?? []) ?: $type[$this->l->locale === 'fr' ? 1 : 0],
            'period' => $this->period($p['start_date'] ?? null, $p['end_date'] ?? null),
            'status' => $p['work_status'],
            'featured' => (bool) $p['featured'],
            'pillars' => $p['pillars'] ?? [],
            'tools' => $this->tools($p['skill_ids'] ?? []),
            'cover' => $this->image($p['cover_id'] ?? null),
            'mark' => ($p['mark'] ?? '') ?: mb_substr($this->l->text($p['title']), 0, 12),
            'illustration' => ($p['illustration'] ?? '') ?: null,
            'steps' => $this->lines($p['illustration_steps'] ?? []),
        ];
    }

    public function project(string $slug): ?array
    {
        $p = $this->rows(Models\Project::class)->firstWhere('slug', $slug);
        if (! $p) {
            return null;
        }
        $links = $this->links($p['links'] ?? []);
        $labels = $this->l->locale === 'fr' ? ['Code source', 'Démonstration'] : ['Source code', 'Demonstration'];
        foreach ([[$p['repo_url'] ?? null, $labels[0]], [$p['demo_url'] ?? null, $labels[1]]] as [$url, $label]) {
            if ($url && ! in_array($url, array_column($links, 'url'), true)) {
                array_unshift($links, ['label' => $label, 'url' => $url]);
            }
        }

        return $this->projectCard($p) + [
            'highlights' => $this->lines($p['highlights'] ?? []),
            'sections' => $this->sections($p, ['context', 'problem', 'objectives', 'features', 'responsibilities', 'decisions', 'architecture', 'implementation', 'results', 'lessons']),
            'collaborators' => array_map(fn ($c) => ['name' => $c['name'], 'role' => $this->l->text($c['role'] ?? [])], $p['collaborators'] ?? []),
            'gallery' => $this->images($p['gallery'] ?? []),
            'links' => $links,
            'seo' => $this->seo($p),
        ];
    }

    /** The project after this one, in order, wrapping round. */
    public function nextProject(string $slug): ?array
    {
        return $this->after($this->projects(), $slug);
    }

    private function after(Collection $items, string $slug): ?array
    {
        $at = $items->search(fn ($i) => $i['slug'] === $slug);
        if ($at === false || $items->count() < 2) {
            return null;
        }

        return $items[($at + 1) % $items->count()];
    }

    private function seo(array $row): array
    {
        return ['title' => $this->l->text($row['seo_title'] ?? []), 'description' => $this->l->text($row['seo_description'] ?? [])];
    }

    // ---- Research ----

    private const OUTPUT_TYPES = [
        'publication' => ['Publication', 'Publication'], 'poster' => ['Poster', 'Poster'], 'presentation' => ['Presentation', 'Présentation'],
        'report' => ['Report', 'Rapport'], 'software' => ['Software', 'Logiciel'], 'dataset' => ['Dataset', 'Jeu de données'], 'other' => ['Other', 'Autre'],
    ];

    private const ORG_KINDS = [
        'university' => ['University', 'Université'], 'laboratory' => ['Laboratory', 'Laboratoire'], 'team' => ['Research team', 'Équipe de recherche'],
        'school' => ['Scientific school', 'École scientifique'], 'company' => ['Company', 'Entreprise'], 'other' => ['Other', 'Autre'],
    ];

    private function word(array $pair): string
    {
        return $pair[$this->l->locale === 'fr' ? 1 : 0];
    }

    private function organisationRef(array $o): array
    {
        return [
            'slug' => $o['slug'],
            'url' => $this->l->path("/research/at/{$o['slug']}"),
            'name' => $o['name'],
            'kind' => $this->word(self::ORG_KINDS[$o['kind']] ?? self::ORG_KINDS['other']),
            'relation' => $this->l->text($o['relation'] ?? []),
        ];
    }

    /** Published organisations for these ids, in the order given. */
    private function organisationsFor(?array $ids): array
    {
        return collect($ids ?? [])->map(fn ($id) => $this->row(Models\Organisation::class, $id))
            ->filter()->map(fn ($o) => $this->organisationRef($o))->values()->all();
    }

    private function statusLabel(string $status): string
    {
        return $this->word(['ongoing' => ['Ongoing', 'En cours'], 'completed' => ['Completed', 'Terminé'], 'planned' => ['Planned', 'Prévu'], 'concept' => ['Concept', 'Concept']][$status] ?? [$status, $status]);
    }

    public function research(): Collection
    {
        return $this->cache['research.entries'] ??= $this->rows(Models\ResearchItem::class)->map(fn ($r) => $this->researchEntry($r));
    }

    private function researchEntry(array $r): array
    {
        $people = collect($r['people'] ?? [])->map(function ($link) {
            $this->cache['people'] ??= Models\Person::query()->get()->keyBy('id');
            $person = $this->cache['people']->get($link['person_id']);

            return $person ? ['name' => $person->name, 'role' => $this->l->text($link['role'] ?? []) ?: $this->l->text($person->title ?? []), 'url' => $person->url] : null;
        })->filter()->values()->all();

        $lang = ($r['title_lang'] ?? '') ?: null;
        $foreign = $lang !== null && $lang !== $this->l->locale;
        $url = $this->l->path("/research/{$r['slug']}");

        return [
            'slug' => $r['slug'],
            'url' => $url,
            // A title written in another language is kept as written, with its translation beside it.
            'title' => $foreign ? ($r['title'][$lang] ?? $this->l->text($r['title'])) : $this->l->text($r['title']),
            'titleLang' => $foreign ? $lang : null,
            'gloss' => $foreign ? ($r['title'][$this->l->locale] ?? null) : null,
            'shortTitle' => $this->l->text($r['short_title'] ?? []) ?: $this->l->text($r['title']),
            'summary' => $this->l->text($r['summary'] ?? []),
            'nature' => $this->l->text($r['nature'] ?? []),
            'status' => $r['work_status'],
            'statusLabel' => $this->statusLabel($r['work_status']),
            'period' => $this->period($r['start_date'] ?? null, $r['end_date'] ?? null, $r['work_status'] === 'ongoing'),
            'pillars' => $r['pillars'] ?? [],
            'figure' => ($r['figure'] ?? '') ?: null,
            'image' => $this->image($r['image_id'] ?? null),
            'context' => $this->l->html($r['context'] ?? []),
            'objective' => $this->l->html($r['objective'] ?? []),
            'questions' => $this->lines($r['questions'] ?? []),
            'contributions' => $this->lines($r['contributions'] ?? []),
            'activities' => $this->lines($r['activities'] ?? []),
            'methods' => $this->lines($r['methods'] ?? []),
            'sections' => $this->sections($r, ['body', 'question', 'method', 'current_state']),
            'where' => $this->organisationsFor($r['organisation_ids'] ?? []),
            'people' => $people,
            'tools' => $this->tools($r['skill_ids'] ?? []),
            'links' => [...$this->links($r['links'] ?? []), ...(empty($r['url']) ? [] : [['label' => $this->word(['Open', 'Ouvrir']), 'url' => $r['url']]])],
            'related' => $this->rows(Models\Experience::class)->where('research_item_id', $r['id'])
                ->map(fn ($e) => ['label' => $e['organisation'].' · '.$this->l->text($e['role']), 'url' => $this->link('/experience')])
                ->filter(fn ($e) => $e['url'])->values()->all(),
            'outputs' => $this->outputs()->where('researchSlug', $r['slug'])->values()->all(),
            'seo' => $this->seo($r),
        ];
    }

    public function nextResearch(string $slug): ?array
    {
        return $this->after($this->research(), $slug);
    }

    public function outputs(): Collection
    {
        return $this->cache['outputs'] ??= $this->rows(Models\Publication::class)->map(function ($p) {
            $research = $this->row(Models\ResearchItem::class, $p['research_item_id'] ?? null);
            $organisation = $this->row(Models\Organisation::class, $p['organisation_id'] ?? null);

            return [
                'type' => $p['type'] ?? 'publication',
                'typeLabel' => $this->word(self::OUTPUT_TYPES[$p['type'] ?? 'publication'] ?? self::OUTPUT_TYPES['other']),
                'title' => $this->l->text($p['title']),
                'authors' => $p['authors'] ?? null,
                'venue' => $p['venue'] ?? null,
                'date' => $this->date($p['date'] ?? null),
                'note' => $this->l->text($p['note'] ?? []),
                'abstract' => $this->l->html($p['abstract'] ?? []),
                'doi' => $p['doi'] ?? null,
                'url' => $p['url'] ?? null,
                'urlLabel' => $this->l->text($p['url_label'] ?? []) ?: $this->word(['Open', 'Ouvrir']),
                'researchSlug' => $research['slug'] ?? null,
                'organisationSlug' => $organisation['slug'] ?? null,
                'from' => $research ? [
                    'title' => $this->l->text($research['short_title'] ?? []) ?: $this->l->text($research['title']),
                    'url' => $this->l->path("/research/{$research['slug']}"),
                ] : null,
            ];
        });
    }

    public function organisations(): Collection
    {
        return $this->rows(Models\Organisation::class)->map(function ($o) {
            $parent = $this->row(Models\Organisation::class, $o['parent_id'] ?? null);

            return $this->organisationRef($o) + [
                'id' => $o['id'],
                'affiliated' => (bool) $o['affiliated'],
                'longName' => $o['long_name'] ?? null,
                'note' => $this->l->text($o['note'] ?? []),
                'lead' => $o['lead'] ?? null,
                'link' => $o['url'] ?? null,
                'linkLabel' => $this->l->text($o['url_label'] ?? []) ?: $this->word(['Website', 'Site web']),
                'partners' => array_column($this->organisationsFor($o['partner_ids'] ?? []), 'name'),
                'parent' => $parent ? $this->organisationRef($parent) : null,
                'researchCount' => $this->rows(Models\ResearchItem::class)->filter(fn ($r) => in_array($o['id'], $r['organisation_ids'] ?? [], true))->count(),
            ];
        });
    }

    public function affiliation(string $slug): ?array
    {
        $organisation = $this->organisations()->firstWhere('slug', $slug);
        if (! $organisation) {
            return null;
        }
        $research = $this->research()->filter(fn ($r) => in_array($slug, array_column($r['where'], 'slug'), true))->values();
        $slugs = $research->pluck('slug');

        return [
            'organisation' => $organisation,
            'research' => $research->all(),
            'outputs' => $this->outputs()->filter(fn ($o) => $slugs->contains($o['researchSlug']) || $o['organisationSlug'] === $slug)->values()->all(),
        ];
    }

    // ---- Certifications ----

    public function certifications(): Collection
    {
        return $this->rows(Models\Certification::class)->map(function ($c) {
            $document = $this->file($c['document_id'] ?? null);
            $external = $c['verification_url'] ?? null;

            return [
                'slug' => $c['slug'],
                'url' => $this->l->path("/certifications/{$c['slug']}"),
                'href' => $external ?: ($document ?: $this->l->path("/certifications/{$c['slug']}")),
                'name' => $c['official_name'],
                'title' => $this->l->text($c['title'] ?? []),
                'issuer' => $c['issuer'] ?? null,
                'kind' => $this->l->text($c['kind_label'] ?? []) ?: $this->word(['certification' => ['Certification', 'Certification'], 'course' => ['Course completion', 'Cours terminé'], 'learning_path' => ['Learning path completion', 'Parcours terminé']][$c['kind']] ?? [$c['kind'], $c['kind']]),
                'issued' => $this->date($c['issue_date'] ?? null),
                'expires' => $this->date($c['expiry_date'] ?? null),
                'credentialId' => $c['credential_id'] ?? null,
                'verificationUrl' => $external,
                'topic' => $this->l->text($c['category'] ?? []),
                'description' => $this->l->text($c['description'] ?? []),
                'outcomes' => $this->l->html($c['outcomes'] ?? []),
                'image' => $this->image($c['image_id'] ?? null),
                'documentUrl' => $document,
                'tools' => $this->tools($c['skill_ids'] ?? []),
                'seo' => $this->seo($c),
            ];
        });
    }

    // ---- Trajectory ----

    public function experiences(): Collection
    {
        return $this->rows(Models\Experience::class)->map(function ($e) {
            $related = [];
            if ($research = $this->row(Models\ResearchItem::class, $e['research_item_id'] ?? null)) {
                $related[] = ['label' => $this->word(['As research work', 'Comme travail de recherche']), 'url' => $this->link("/research/{$research['slug']}")];
            }
            if ($project = $this->row(Models\Project::class, $e['project_id'] ?? null)) {
                $related[] = ['label' => $this->l->text($project['title']), 'url' => $this->link("/projects/{$project['slug']}")];
            }

            return [
                'id' => $e['id'],
                'org' => $e['organisation'],
                'role' => $this->l->text($e['role']),
                'type' => $e['type'] ?? 'internship',
                'place' => $e['location'] ?? null,
                'start' => $e['start_date'] ?? null,
                'end' => $e['end_date'] ?? null,
                'current' => (bool) ($e['current'] ?? false),
                'period' => $this->period($e['start_date'] ?? null, $e['end_date'] ?? null, (bool) ($e['current'] ?? false)),
                'summary' => $this->l->text($e['summary'] ?? []),
                'points' => $this->lines($e['highlights'] ?? []),
                'html' => $this->l->html($e['details'] ?? []),
                'tools' => $this->tools($e['skill_ids'] ?? []),
                'images' => $this->images($e['gallery'] ?? []),
                'related' => array_values(array_filter($related, fn ($r) => $r['url'])),
                'link' => $e['url'] ?? null,
            ];
        });
    }

    public function education(): Collection
    {
        return $this->rows(Models\Education::class)->map(function ($e) {
            $research = $this->row(Models\ResearchItem::class, $e['research_item_id'] ?? null);

            return [
                'id' => $e['id'],
                'degree' => $this->l->text($e['degree']),
                'field' => $this->l->text($e['field'] ?? []),
                'institution' => $e['institution'],
                'location' => $e['location'] ?? null,
                'start' => $e['start_date'] ?? null,
                'end' => $e['end_date'] ?? null,
                'ongoing' => (bool) ($e['current'] ?? false),
                'period' => $this->period($e['start_date'] ?? null, $e['end_date'] ?? null, (bool) ($e['current'] ?? false)),
                'html' => $this->l->html($e['details'] ?? []),
                'researchUrl' => $research ? $this->link("/research/{$research['slug']}") : null,
            ];
        });
    }

    public function achievements(): Collection
    {
        return $this->rows(Models\Achievement::class)->map(function ($a) {
            $links = $this->links($a['links'] ?? []);
            if (! empty($a['url'])) {
                $links[] = ['label' => $this->word(['Open', 'Ouvrir']), 'url' => $a['url']];
            }

            return [
                'id' => $a['id'],
                'title' => $this->l->text($a['title']),
                'kind' => $a['kind'],
                'rank' => ($a['rank'] ?? 0) ?: null,
                'scope' => $this->l->text($a['scope'] ?? []),
                'date' => $this->period($a['date'] ?? null, $a['end_date'] ?? null),
                'detail' => $this->l->text($a['description'] ?? []),
                'issuer' => $a['issuer'] ?? null,
                'links' => $links,
                'image' => $this->image($a['image_id'] ?? null),
                'pillars' => $a['pillars'] ?? [],
            ];
        });
    }

    public function community(): Collection
    {
        return $this->rows(Models\Involvement::class)->map(fn ($i) => [
            'id' => $i['id'],
            'role' => $this->l->text($i['role']),
            'what' => $this->l->text($i['what'] ?? []),
            'period' => $this->l->text($i['period'] ?? []) ?: $this->date($i['date'] ?? null),
            'url' => $i['url'] ?? null,
        ]);
    }

    public function story(): array
    {
        return $this->rows(Models\StoryChapter::class)->map(fn ($c) => [
            'id' => $c['id'],
            'title' => $this->l->text($c['title']),
            'html' => $this->l->html($c['body'] ?? []),
            'photo' => $this->image($c['image_id'] ?? null),
        ])->all();
    }

    public function documents(): array
    {
        return $this->rows(Models\Document::class)->filter(fn ($d) => ! empty($d['visible']))
            ->map(fn ($d) => ['title' => $this->l->text($d['title']), 'purpose' => $d['purpose'], 'url' => $this->file($d['file_id'])])
            ->filter(fn ($d) => $d['url'])->values()->all();
    }

    // ---- The pages ----

    /** Heading and introduction of a built-in page. */
    public function section(string $key): array
    {
        $stored = $this->settings()->sections[$key] ?? [];

        return [
            'heading' => $this->l->text($stored['title'] ?? []) ?: Resources::ROUTES[$key],
            'intro' => $this->l->text($stored['intro'] ?? []),
            'seo' => ['title' => $this->l->text($stored['seo_title'] ?? []), 'description' => $this->l->text($stored['seo_description'] ?? [])],
        ];
    }

    public function closing(): array
    {
        return [
            'title' => $this->copy('cta_title'),
            'button' => $this->copy('cta_button'),
            'url' => $this->link('/contact'),
            'secondary' => $this->secondaryProfile(),
            'note' => $this->l->text($this->profile()->availability ?? []),
        ];
    }

    private function secondaryProfile(): ?array
    {
        $github = Models\SocialLink::query()->ordered()->where('visible', true)->where('kind', 'github')->first();

        return $github ? ['label' => $github->label, 'url' => $github->url] : null;
    }

    /** The pillars, each with what stands beside its photograph. */
    public function pillars(): array
    {
        $categories = collect($this->toolboxById());

        return Models\Pillar::query()->ordered()->where('visible', true)->get()->values()->map(function ($pillar, $i) use ($categories) {
            $feature = [
                'kind' => $pillar->feature_kind,
                'label' => $this->l->text($pillar->feature_label ?? []),
                'note' => $this->l->text($pillar->feature_note ?? []),
                'text' => $this->l->text($pillar->feature_text ?? []),
                'url' => $this->link($pillar->feature_url),
                'tools' => [],
            ];
            if ($pillar->feature_kind === 'project') {
                $project = $this->reachable('/projects') ? $this->row(Models\Project::class, $pillar->feature_project_id) : null;
                $feature['text'] = $project ? $this->l->text($project['title']) : '';
                $feature['url'] = $project ? $this->link("/projects/{$project['slug']}") : null;
            }
            if ($pillar->feature_kind === 'skills') {
                $feature['tools'] = $categories->get($pillar->feature_skill_category_id, []);
            }

            return [
                'key' => $pillar->key,
                'number' => str_pad((string) ($i + 1), 2, '0', STR_PAD_LEFT),
                'title' => $this->l->text($pillar->title),
                'short' => $this->l->text($pillar->short_title ?? []) ?: $this->l->text($pillar->title),
                'summary' => $this->l->text($pillar->summary ?? []),
                'verbs' => $this->l->text($pillar->verbs ?? []),
                'photo' => $this->image($pillar->photo_id),
                'feature' => $feature,
            ];
        })->all();
    }

    private function toolboxById(): array
    {
        return $this->skills()->groupBy('skill_category_id')->map(fn ($group) => $group->map(fn ($s) => $this->tool($s))->values()->all())->all();
    }

    private function person(): array
    {
        $profile = $this->profile();
        [$first, $last] = array_pad(explode(' ', trim($profile->name), 2), 2, '');

        return ['name' => $profile->name, 'first' => $first, 'last' => $last];
    }

    public function home(): array
    {
        $profile = $this->profile();
        $settings = $this->settings();
        $sections = array_values(array_filter(
            $settings->home_sections ?: Copy::defaultSections(),
            fn ($s) => ! empty($s['visible']),
        ));
        $projects = $this->reachable('/projects') ? $this->projects() : collect();
        $featured = $projects->where('featured', true)->values();

        $actions = [];
        foreach (['primary', 'secondary', 'tertiary'] as $kind) {
            $target = Copy::value($settings->copy ?? [], "hero_{$kind}_url");
            $url = $this->external($target) ? $target : $this->link($target);
            $label = $this->copy("hero_{$kind}_label");
            if ($url && $label !== '') {
                $actions[] = ['kind' => $kind, 'label' => $label, 'url' => $url, 'external' => $this->external($target)];
            }
        }

        return [
            'sections' => array_column($sections, 'key'),
            'hero' => $this->person() + [
                'line' => $this->l->text($profile->positioning ?? []),
                'availability' => $this->l->text($profile->availability ?? []),
                'actions' => $actions,
                'pillars' => $this->pillars(),
            ],
            'work' => ['title' => $this->copy('work_title'), 'url' => $this->link('/projects'), 'items' => ($featured->isNotEmpty() ? $featured : $projects)->take(4)->values()->all()],
            'about' => [
                'title' => $this->copy('about_title'),
                'text' => $this->l->text($profile->summary ?? []),
                'photo' => $this->image($profile->photo_id),
                'url' => $this->link('/about'),
            ],
            'path' => $this->path(),
            'research' => [
                'label' => $this->copy('research_label'),
                'title' => $this->copy('research_title'),
                'url' => $this->link('/research'),
                'items' => $this->reachable('/research') ? $this->research()->all() : [],
            ],
            'results' => ['title' => $this->copy('results_title'), 'url' => $this->link('/achievements'), 'items' => $this->reachable('/achievements') ? $this->achievements()->whereNotNull('rank')->values()->all() : []],
            'certifications' => ['title' => $this->copy('certs_title'), 'text' => $this->copy('certs_text'), 'url' => $this->link('/certifications'), 'items' => $this->reachable('/certifications') ? $this->certifications()->take(3)->values()->all() : []],
            'cta' => $this->closing(),
        ];
    }

    /** Experience and education side by side, never merged. */
    public function path(): array
    {
        return [
            'experience' => ['url' => $this->link('/experience'), 'items' => $this->reachable('/experience') ? $this->experiences()->all() : []],
            'education' => ['url' => $this->link('/education'), 'items' => $this->reachable('/education') ? $this->education()->all() : []],
        ];
    }

    public function about(): array
    {
        $profile = $this->profile();

        return $this->section('about') + [
            'summary' => $this->l->text($profile->summary ?? []),
            'biography' => $this->l->html($profile->biography ?? []),
            'gallery' => $this->images($this->settings()->about_gallery ?? []),
            'pillars' => $this->pillars(),
            'how' => [
                'title' => $this->copy('how_title'),
                'strengths' => $this->l->text($profile->strengths ?? []),
                'motto' => $this->l->text($profile->motto ?? []),
                'availability' => $this->l->text($profile->availability ?? []),
                'languages' => $this->l->text($profile->languages ?? []),
                'softSkills' => $this->lines($profile->soft_skills ?? []),
            ],
            'story' => ['title' => $this->copy('story_title'), 'motto' => $this->l->text($profile->motto ?? []), 'chapters' => $this->story()],
            'path' => $this->path(),
            'community' => ['title' => $this->copy('community_title'), 'items' => $this->community()->all()],
            'cta' => $this->closing(),
        ];
    }

    public function experiencePage(): array
    {
        return $this->section('experience') + [
            'jobs' => $this->experiences()->all(),
            'educationCount' => $this->education()->count(),
            'educationUrl' => $this->link('/education'),
            'toolbox' => ['title' => $this->copy('toolbox_title'), 'groups' => $this->toolbox()],
            'cta' => $this->closing(),
        ];
    }

    public function educationPage(): array
    {
        return $this->section('education') + [
            'items' => $this->education()->all(),
            'experienceCount' => $this->experiences()->count(),
            'experienceUrl' => $this->link('/experience'),
            'certificationsUrl' => $this->link('/certifications'),
            'cta' => $this->closing(),
        ];
    }

    public function researchPage(): array
    {
        return $this->section('research') + [
            'entries' => $this->research()->all(),
            'affiliations' => ['title' => $this->copy('affiliations_title'), 'items' => $this->organisations()->where('affiliated', true)->values()->all()],
            'outputs' => ['title' => $this->copy('outputs_title'), 'items' => $this->outputs()->all()],
            'cta' => $this->closing(),
        ];
    }

    // ---- Custom pages, built from blocks ----

    public function page(Models\Page $page): ?array
    {
        $draft = $this->drafts[Models\Page::class.':'.$page->id] ?? null;
        $data = $draft ? $draft->values() : ($page->status === 'published' ? $page->published : null);
        if (! $data) {
            return null;
        }

        return [
            'title' => $this->l->text($data['title']),
            'summary' => $this->l->text($data['summary'] ?? []),
            'blocks' => array_map(fn ($block) => $this->block($block), $data['blocks'] ?? []),
        ];
    }

    private function block(array $block): array
    {
        $d = $block['data'];
        $text = fn (string $key) => $this->l->text($d[$key] ?? []);

        $props = match ($block['type']) {
            'hero' => ['title' => $text('title'), 'text' => $text('text'), 'image' => $this->image($d['media_id'] ?? null), 'buttonLabel' => $text('button_label'), 'buttonUrl' => $this->link($d['button_url'] ?? null)],
            'pillars' => ['heading' => $text('heading'), 'pillars' => $this->pillars()],
            'richText' => ['heading' => $text('heading'), 'html' => $this->l->html($d['body'] ?? [])],
            'image' => ['image' => $this->image($d['media_id'] ?? null), 'caption' => $text('caption')],
            'gallery' => ['heading' => $text('heading'), 'images' => $this->images($d['media_ids'] ?? [])],
            'video' => ['title' => $text('title'), 'embed' => self::embed($d['url'] ?? '')],
            'projects' => ['heading' => $text('heading'), 'items' => $this->showcase($d)],
            'timeline' => ['heading' => $text('heading'), 'entries' => $this->timeline($d)],
            'quote' => ['text' => $text('text'), 'attribution' => $d['attribution'] ?? null],
            'cta' => ['title' => $text('title'), 'text' => $text('text'), 'label' => $text('label'), 'url' => $this->link($d['url'] ?? null)],
            'skills' => ['heading' => $text('heading'), 'groups' => $this->toolbox()],
            'statistics' => ['heading' => $text('heading'), 'items' => array_map(fn ($i) => ['value' => $i['value'], 'label' => $this->l->text($i['label']), 'source' => $this->l->text($i['source'] ?? [])], $d['items'] ?? [])],
            'divider' => ['label' => $text('label')],
            'columns' => ['heading' => $text('heading'), 'items' => array_map(fn ($i) => ['heading' => $this->l->text($i['heading'] ?? []), 'html' => $this->l->html($i['body'] ?? []), 'image' => $this->image($i['media_id'] ?? null)], $d['items'] ?? [])],
            default => [],
        };

        return ['id' => $block['id'], 'type' => $block['type'], 'tone' => $d['tone'] ?? 'plain', 'hideOnMobile' => ! empty($d['hide_on_mobile'])] + $props;
    }

    private function showcase(array $d): array
    {
        if (! $this->reachable('/projects')) {
            return [];
        }
        $projects = $this->projects();
        $slugs = collect($d['project_ids'] ?? [])->map(fn ($id) => $this->row(Models\Project::class, $id)['slug'] ?? null)->filter();
        $items = match ($d['mode'] ?? 'featured') {
            'selected' => $slugs->map(fn ($slug) => $projects->firstWhere('slug', $slug)),
            'latest' => $projects,
            default => $projects->where('featured', true),
        };

        return $items->take($d['limit'] ?? 3)->values()->all();
    }

    private function timeline(array $d): array
    {
        $entry = fn ($title, $place, $period, $summary) => compact('title', 'place', 'period', 'summary');
        $source = $d['source'] ?? 'manual';
        // A hidden page's entries do not reappear through a block.
        if ($source !== 'manual' && ! $this->reachable("/$source")) {
            return [];
        }
        $entries = match ($source) {
            'experience' => $this->experiences()->map(fn ($e) => $entry($e['role'], $e['org'], $e['period'], $e['summary'])),
            'education' => $this->education()->map(fn ($e) => $entry($e['degree'], $e['institution'], $e['period'], $e['field'])),
            'achievements' => $this->achievements()->map(fn ($a) => $entry($a['title'], $a['issuer'], $a['date'], $a['detail'])),
            default => collect($d['items'] ?? [])->map(fn ($i) => $entry($this->l->text($i['title']), $i['place'], $i['date'], $this->l->text($i['text'] ?? []))),
        };

        return $entries->take($d['limit'] ?? 6)->values()->all();
    }

    /** Only known video hosts are turned into an embed address. */
    public static function embed(string $url): ?string
    {
        if (preg_match('#^https://(?:www\.)?(?:youtube\.com/watch\?v=|youtu\.be/)([A-Za-z0-9_-]{11})#', $url, $m)) {
            return "https://www.youtube-nocookie.com/embed/{$m[1]}";
        }
        if (preg_match('#^https://(?:www\.)?vimeo\.com/(\d+)#', $url, $m)) {
            return "https://player.vimeo.com/video/{$m[1]}";
        }

        return null;
    }

    public static function pillarKeys(): array
    {
        return Fields::PILLARS;
    }
}
