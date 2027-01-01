<?php

namespace Database\Seeders;

use App\Content\Blocks;
use App\Models;
use App\Services\ContentImporter;
use Illuminate\Database\Seeder;

/** A fresh installation: the initial content (content.php) and a few page templates. */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (Models\Pillar::exists()) {
            return;
        }
        app(ContentImporter::class)->import();
        $this->templates();
    }

    private function templates(): void
    {
        $t = fn (string $en, string $fr) => ['en' => $en, 'fr' => $fr];
        $block = fn (string $type, array $data = []) => ['type' => $type, 'data' => $data];

        foreach ([
            ['Project story', 'Long account of one project', [
                $block('hero', ['title' => $t('Project name', 'Nom du projet')]),
                $block('image'),
                $block('columns', ['items' => [['heading' => $t('Problem', 'Problème')], ['heading' => $t('My role', 'Mon rôle')]]]),
                $block('richText', ['heading' => $t('How it works', 'Fonctionnement')]),
                $block('gallery'),
            ]],
            ['Research note', 'Question, method and current state', [
                $block('hero', ['title' => $t('Research question', 'Question de recherche')]),
                $block('richText', ['heading' => $t('Question', 'Question')]),
                $block('richText', ['heading' => $t('Method', 'Méthode')]),
                $block('richText', ['heading' => $t('Current state', 'État actuel')]),
            ]],
            ['Article', 'Headline and long text', [$block('hero', ['title' => $t('Article title', 'Titre de l’article')]), $block('richText')]],
        ] as [$name, $description, $blocks]) {
            Models\PageTemplate::create(['name' => $name, 'description' => $description, 'blocks' => Blocks::parse($blocks)]);
        }
    }
}
