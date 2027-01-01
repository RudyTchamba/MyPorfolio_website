<?php

namespace Database\Seeders;

use App\Models;
use App\Services\MediaLibrary;
use App\Services\Publisher;
use Illuminate\Database\Seeder;

/**
 * Obvious placeholder entries, for looking at the layouts with several cards and for the browser
 * tests. They are not facts about anyone. Never run this on a real site:
 *   php artisan db:seed --class=SampleSeeder
 */
class SampleSeeder extends Seeder
{
    public function run(): void
    {
        abort_if(app()->isProduction(), 1, 'Sample content is refused in production.');
        $publisher = app(Publisher::class);
        $library = app(MediaLibrary::class);

        $image = function (string $label, array $rgb) use ($library) {
            $canvas = imagecreatetruecolor(1200, 750);
            imagefill($canvas, 0, 0, imagecolorallocate($canvas, ...$rgb));
            $white = imagecolorallocate($canvas, 255, 255, 255);
            imagefilledrectangle($canvas, 90, 90, 1110, 110, $white);
            imagefilledrectangle($canvas, 90, 640, 600, 660, $white);
            imagefilledellipse($canvas, 940, 560, 190, 190, $white);
            for ($i = 0; $i < 3; $i++) {
                imagestring($canvas, 5, 90, 340 + $i * 30, "SAMPLE IMAGE - $label", $white);
            }
            $path = tempnam(sys_get_temp_dir(), 'sample');
            imagepng($canvas, $path);
            $media = $library->store($path, "sample-$label.png", ['en' => "Sample placeholder image $label"]);
            unlink($path);

            return $media->id;
        };

        $colours = [[15, 92, 74], [110, 42, 85], [20, 33, 29], [120, 90, 20]];
        foreach (['A', 'B', 'C', 'D'] as $i => $letter) {
            $certification = new Models\Certification(['position' => $i + 1]);
            $certification->write([
                'official_name' => "Sample Certification $letter (placeholder)",
                'slug' => 'sample-certification-'.strtolower($letter),
                'issuer' => 'Placeholder Issuer',
                'kind' => $i === 3 ? 'course' : 'certification',
                'completion_confirmed' => true,
                'issue_date' => '2026-0'.($i + 1),
                'credential_id' => "SAMPLE-000$letter",
                'description' => ['en' => 'Placeholder text showing where the description of what was learned appears.', 'fr' => 'Texte fictif montrant où s’affiche la description des acquis.'],
                'image_id' => $image("cert-$letter", $colours[$i]),
                'pillars' => [['software'], ['data'], ['research'], ['data', 'software']][$i],
            ]);
            $publisher->publish($certification->refresh());
        }

        foreach (['One', 'Two', 'Three'] as $i => $n) {
            $project = new Models\Project(['position' => 10 + $i]);
            $project->write([
                'slug' => 'sample-project-'.strtolower($n),
                'title' => ['en' => "Sample project {$n}: a placeholder with a longer title", 'fr' => "Projet fictif {$n} : un titre de remplissage plus long"],
                'summary' => ['en' => 'Placeholder summary used to check how cards reflow between the two layouts.', 'fr' => 'Résumé fictif servant à vérifier la disposition des cartes.'],
                'type' => ['software', 'ai-data', 'research'][$i],
                'work_status' => ['completed', 'ongoing', 'concept'][$i],
                'pillars' => [['software'], ['data'], ['research']][$i],
                'featured' => true,
                'cover_id' => $image("project-$n", $colours[$i]),
                'context' => ['en' => str_repeat("Placeholder paragraph describing the context of a sample project.\n\n", 6)],
                'problem' => ['en' => str_repeat("Placeholder paragraph describing the problem addressed.\n\n", 6)],
                'implementation' => ['en' => str_repeat("Placeholder paragraph describing the implementation.\n\n", 6)],
            ]);
            $publisher->publish($project->refresh());
        }
    }
}
