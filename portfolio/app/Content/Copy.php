<?php

namespace App\Content;

/**
 * The editorial texts of the built-in pages, with the order of the home page. Stored in settings, so a
 * new frontend finds the same words. `defaults()` is what shows until the owner writes their own.
 */
final class Copy
{
    /** key => [dashboard label, group, English, French] */
    private const TEXTS = [
        'hero_primary_label' => ['First button', 'Home: opening', 'See the work', 'Voir les travaux'],
        'hero_primary_url' => ['First button: link', 'Home: opening', '/projects', null],
        'hero_secondary_label' => ['Second button', 'Home: opening', 'Get in touch', 'Me contacter'],
        'hero_secondary_url' => ['Second button: link', 'Home: opening', '/contact', null],
        'hero_tertiary_label' => ['Third link', 'Home: opening', 'GitHub', 'GitHub'],
        'hero_tertiary_url' => ['Third link: address', 'Home: opening', 'https://github.com/RudyTchamba', null],
        'work_title' => ['Selected work: heading', 'Home: sections', 'Selected work', 'Travaux choisis'],
        'about_title' => ['About me: heading', 'Home: sections', 'Student, developer, researcher', 'Étudiant, développeur, chercheur'],
        'research_label' => ['Research: small heading', 'Home: sections', 'Research', 'Recherche'],
        'research_title' => ['Research: heading', 'Home: sections', 'Questions, in more than one place.', 'Des questions, en plus d’un lieu.'],
        'results_title' => ['Competition results: heading', 'Home: sections', 'Placed in competition', 'Classements en compétition'],
        'certs_title' => ['Certifications: heading', 'Home: sections', 'Certifications', 'Certifications'],
        'certs_text' => ['Certifications: sentence', 'Home: sections', '', ''],
        'cta_title' => ['Closing invitation', 'Closing invitation', 'Let’s build something worth questioning.', 'Construisons quelque chose qui mérite d’être questionné.'],
        'cta_button' => ['Closing invitation: button', 'Closing invitation', 'Start a conversation', 'Commencer une conversation'],
        'how_title' => ['How I work: heading', 'About page', 'How I work', 'Ma façon de travailler'],
        'story_title' => ['Longer account: heading', 'About page', 'Beyond the CV', 'Au-delà du CV'],
        'community_title' => ['Community: heading', 'About page', 'Community', 'Communauté'],
        'toolbox_title' => ['Tools: heading', 'Experience page', 'Toolbox', 'Boîte à outils'],
        'affiliations_title' => ['Affiliations: heading', 'Research page', 'Affiliations and programmes', 'Affiliations et programmes'],
        'outputs_title' => ['Contributions: heading', 'Research page', 'Scientific contributions', 'Contributions scientifiques'],
    ];

    public static function fields(): array
    {
        $fields = [];
        foreach (self::TEXTS as $key => [$label, $group, , $french]) {
            $fields[] = str_ends_with($key, '_url')
                ? Fields::make($key, $label, 'url', ['group' => $group])
                : Fields::tr($key, $label, $key === 'certs_text' ? 'textarea' : 'text', ['group' => $group]);
        }
        $fields[] = Fields::make('home_sections', 'Sections under the opening, in order', 'list', ['item' => 'section', 'group' => 'Home: order', 'fields' => [
            Fields::make('key', 'Section', 'select', ['options' => Fields::options(Resources::HOME_SECTIONS)]),
            Fields::make('visible', 'Visible', 'boolean', ['default' => true]),
        ]]);
        $fields[] = Fields::make('about_gallery', 'Photographs at the top of About, in order', 'mediaList', ['group' => 'About page']);

        return $fields;
    }

    /** A stored value, or the built-in wording when the owner has left it empty. */
    public static function value(array $stored, string $key): mixed
    {
        [, , $english, $french] = self::TEXTS[$key];
        $value = $stored[$key] ?? null;
        if (str_ends_with($key, '_url')) {
            return $value ?: $english;
        }

        return ! empty($value) ? $value : array_filter(['en' => $english, 'fr' => $french]);
    }

    public static function defaultSections(): array
    {
        return array_map(fn ($key) => ['key' => $key, 'visible' => true], array_keys(Resources::HOME_SECTIONS));
    }
}
