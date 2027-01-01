<?php

namespace App\Content;

/** Logos bundled with the site, in public/tools/ (sources in public/tools/SOURCES.md), and neutral glyphs. */
final class Logos
{
    public static function options(): array
    {
        $options = ['' => 'None'];
        foreach (glob(public_path('tools/*.{svg,png,webp}'), GLOB_BRACE) ?: [] as $file) {
            $options[basename($file)] = pathinfo($file, PATHINFO_FILENAME);
        }
        $options['html5.svg,css3.svg,javascript.svg'] = 'HTML, CSS and JavaScript';
        // A method has no official mark: a plain drawing says what it is without inventing a brand.
        foreach (Resources::SKILL_GLYPHS as $key => $label) {
            if ($key !== '') {
                $options["glyph:$key"] = "Drawing: $label";
            }
        }

        return $options;
    }
}
