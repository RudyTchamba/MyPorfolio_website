<?php

namespace App\Content;

use App\Models;

/**
 * Every collection the dashboard manages through the shared list and editor. A field declared here
 * gets its validation, its form control and its place in the published snapshot.
 *
 * `publish_requires` lists what a record needs before it can be published; a draft may be incomplete.
 */
final class Resources
{
    /** The built-in pages: each can be hidden, titled and described. */
    public const SECTIONS = ['about', 'projects', 'experience', 'education', 'research', 'certifications', 'achievements', 'contact'];

    public const HOME_SECTIONS = ['statement' => 'Opening sentence', 'work' => 'Selected work', 'about' => 'About me', 'path' => 'Experience and education', 'research' => 'Research', 'results' => 'Competition results', 'certifications' => 'Certifications', 'cta' => 'Closing invitation'];

    public const ROUTES = ['home' => 'Home', 'about' => 'About', 'projects' => 'Projects', 'experience' => 'Experience', 'education' => 'Education', 'research' => 'Research', 'certifications' => 'Certifications', 'achievements' => 'Achievements', 'contact' => 'Contact'];

    /** Drawings a frontend may show for a project or a research entry that has no image. Optional hints. */
    public const ILLUSTRATIONS = ['' => 'None', 'alerte' => 'Agents and a rising flood', 'latex' => 'Sentence to formula', 'face-id' => 'Face comparison', 'night' => 'One night, as a team'];

    public const FIGURES = ['' => 'None', 'costs' => 'Cost table', 'replication' => 'Reproduction steps', 'stack' => 'Fields of a team'];

    public const SKILL_GLYPHS = ['' => 'None', 'database' => 'Database', 'chart' => 'Chart', 'tune' => 'Tuning', 'grid' => 'Network grid', 'twins' => 'Twin networks', 'loop' => 'Pipeline', 'agent' => 'Agent', 'book' => 'Knowledge', 'wave' => 'Audio'];

    private const BY_DATE = 'Listed on the site in this order. New entries appear first.';

    private static ?array $all = null;

    public static function get(string $name): array
    {
        return self::all()[$name] ?? abort(404);
    }

    public static function all(): array
    {
        if (self::$all !== null) {
            return self::$all;
        }

        $f = fn (...$a) => Fields::make(...$a);
        $t = fn (...$a) => Fields::tr(...$a);
        $p = fn (...$a) => Fields::pivot(...$a);
        $slug = $f('slug', 'Address slug', 'slug', ['help' => 'Used in the page address: lowercase words joined by hyphens. An old published address keeps working.']);
        $pillars = $f('pillars', 'Professional pillars', 'pillars');
        $status = $f('work_status', 'Work status', 'select', [
            'options' => Fields::options(['ongoing', 'completed', 'planned', 'concept']),
            'help' => 'Say honestly whether this is finished, in progress or an idea.',
        ]);
        $date = ['help' => 'YYYY, YYYY-MM or YYYY-MM-DD'];
        $skills = $p('skill_ids', 'Skills and tools', 'skills', 'skills');
        $lines = fn (string $name, string $label, array $extra = []) => $f($name, $label, 'list', ['item' => 'line', 'fields' => [$t('text', 'Text', 'textarea', ['required' => true])]] + $extra);
        $links = $f('links', 'Links', 'list', ['item' => 'link', 'max' => 8, 'fields' => [
            $t('label', 'Label', 'text', ['required' => true]),
            $f('url', 'Address', 'url', ['required' => true]),
        ]]);
        $seo = [
            $t('seo_title', 'Search engine title', 'text', ['help' => 'Optional. The title is used when empty.']),
            $t('seo_description', 'Search engine description', 'textarea'),
        ];

        return self::$all = [
            'projects' => [
                'model' => Models\Project::class, 'title' => 'Projects', 'singular' => 'project',
                'publishable' => true, 'orderable' => true, 'label' => 'title', 'columns' => ['type', 'work_status', 'featured'],
                'path' => 'projects', 'publish_requires' => ['summary'],
                'fields' => [
                    $t('title', 'Title', 'text', ['required' => true]),
                    $slug,
                    $t('summary', 'Short description', 'textarea'),
                    $f('type', 'Project type', 'select', ['options' => Fields::options(['software' => 'Software', 'research' => 'Research', 'ai-data' => 'AI & data science', 'hackathon' => 'Hackathon', 'open-source' => 'Open source'])]),
                    $t('type_label', 'Type as shown', 'text', ['help' => 'For example “Computer vision”. The project type is shown when empty.']),
                    $status,
                    $pillars,
                    $f('project_category_id', 'Category', 'relation', ['source' => 'project_categories']),
                    $skills,
                    $f('featured', 'Featured on the home page', 'boolean'),
                    $f('start_date', 'Start date', 'date', $date),
                    $f('end_date', 'End date', 'date', $date),
                    $f('cover_id', 'Cover image', 'media', ['kind' => 'image']),
                    $f('gallery', 'Gallery', 'mediaList'),
                    $f('mark', 'Short name on the cover', 'text', ['max' => 16]),
                    $f('illustration', 'Drawing when there is no cover', 'select', ['options' => Fields::options(self::ILLUSTRATIONS)]),
                    $lines('illustration_steps', 'Captions of the drawing’s steps', ['max' => 4]),
                    $lines('highlights', 'What was done'),
                    $links,
                    $f('repo_url', 'Repository link', 'url'),
                    $f('demo_url', 'Demonstration link', 'url'),
                    $t('context', 'Context', 'markdown'),
                    $t('problem', 'Problem', 'markdown'),
                    $t('objectives', 'Objectives', 'markdown'),
                    $t('features', 'Features', 'markdown'),
                    $t('responsibilities', 'My contribution', 'markdown'),
                    $f('collaborators', 'Collaborators', 'list', ['item' => 'collaborator', 'fields' => [
                        $f('name', 'Name', 'text', ['required' => true]),
                        $t('role', 'Role'),
                    ]]),
                    $t('decisions', 'Technical decisions', 'markdown'),
                    $t('architecture', 'Architecture', 'markdown'),
                    $t('implementation', 'Implementation', 'markdown'),
                    $t('results', 'Verified results', 'markdown', ['help' => 'Only results you can demonstrate.']),
                    $t('lessons', 'Lessons learned', 'markdown'),
                    ...$seo,
                ],
            ],
            'experiences' => [
                'model' => Models\Experience::class, 'title' => 'Professional experience', 'singular' => 'experience',
                'publishable' => true, 'orderable' => true, 'prepend' => true, 'note' => self::BY_DATE, 'label' => 'role', 'columns' => ['organisation', 'start_date'],
                'publish_requires' => ['start_date'],
                'fields' => [
                    $t('role', 'Role', 'text', ['required' => true]),
                    $f('organisation', 'Organisation', 'text', ['required' => true]),
                    $f('type', 'Kind of experience', 'select', ['options' => Fields::options(['internship', 'job', 'freelance', 'volunteering', 'other'])]),
                    $f('location', 'Location'),
                    $f('start_date', 'Start date', 'date', $date),
                    $f('end_date', 'End date', 'date', $date),
                    $f('current', 'I currently work here', 'boolean'),
                    $t('summary', 'Summary', 'textarea'),
                    $lines('highlights', 'Responsibilities and contributions'),
                    $t('details', 'More detail', 'markdown'),
                    $skills,
                    $f('research_item_id', 'Related research', 'relation', ['source' => 'research_items']),
                    $f('project_id', 'Related project', 'relation', ['source' => 'projects']),
                    $f('gallery', 'Images', 'mediaList'),
                    $f('url', 'Organisation website', 'url'),
                    $pillars,
                ],
            ],
            'education' => [
                'model' => Models\Education::class, 'title' => 'Education', 'singular' => 'education entry',
                'publishable' => true, 'orderable' => true, 'prepend' => true, 'note' => self::BY_DATE, 'label' => 'degree', 'columns' => ['institution', 'start_date'],
                'fields' => [
                    $t('degree', 'Degree or training', 'text', ['required' => true]),
                    $t('field', 'Field or specialisation'),
                    $f('institution', 'Institution', 'text', ['required' => true]),
                    $f('location', 'Location'),
                    $f('start_date', 'Start date', 'date', $date),
                    $f('end_date', 'End date', 'date', $date),
                    $f('current', 'In progress (not completed)', 'boolean'),
                    $t('details', 'Details', 'markdown'),
                    $f('research_item_id', 'Related research', 'relation', ['source' => 'research_items']),
                ],
            ],
            'research' => [
                'model' => Models\ResearchItem::class, 'title' => 'Research', 'singular' => 'research activity',
                'publishable' => true, 'orderable' => true, 'label' => 'title', 'columns' => ['kind', 'work_status'],
                'path' => 'research', 'publish_requires' => ['summary'],
                'fields' => [
                    $t('title', 'Title', 'text', ['required' => true, 'max' => 300]),
                    $f('title_lang', 'Language of the original title', 'select', ['options' => Fields::options(['' => 'Same as the page', 'fr' => 'French', 'en' => 'English']), 'help' => 'A title in another language is marked as such and glossed in English.']),
                    $t('short_title', 'Short title'),
                    $slug,
                    $f('kind', 'Kind', 'select', ['options' => Fields::options(['investigation', 'interest'])]),
                    $t('nature', 'Nature', 'text', ['help' => 'For example “Master’s research”, “Research team”, “Laboratory work”.']),
                    $status,
                    $f('start_date', 'Start date', 'date', $date),
                    $f('end_date', 'End date', 'date', $date),
                    $pillars,
                    $t('summary', 'Summary', 'textarea'),
                    $t('context', 'Context', 'markdown'),
                    $t('objective', 'Objective', 'markdown'),
                    $lines('questions', 'Research questions'),
                    $lines('contributions', 'My contribution', ['help' => 'What you did or established. Leave empty until it can be stated truthfully.']),
                    $lines('activities', 'Participation', ['help' => 'Training, seminars and other participation: not a research contribution.']),
                    $lines('methods', 'Methods'),
                    $t('body', 'Description', 'markdown'),
                    $t('question', 'Question (long form)', 'markdown'),
                    $t('method', 'Method (long form)', 'markdown'),
                    $t('current_state', 'Current state', 'markdown', ['help' => 'What is established, and what is not yet.']),
                    $p('organisation_ids', 'Institutions, laboratories and teams', 'organisations', 'organisations'),
                    Fields::make('people', 'People involved', 'list', ['item' => 'person', 'pivot' => 'people', 'key' => 'person_id', 'fields' => [
                        $f('person_id', 'Person', 'relation', ['source' => 'people', 'required' => true]),
                        $t('role', 'Role'),
                    ]]),
                    $skills,
                    $f('figure', 'Explanatory drawing', 'select', ['options' => Fields::options(self::FIGURES)]),
                    $f('image_id', 'Photograph', 'media', ['kind' => 'image']),
                    $links,
                    $f('url', 'Main link', 'url'),
                    ...$seo,
                ],
            ],
            'publications' => [
                'model' => Models\Publication::class, 'title' => 'Scientific outputs', 'singular' => 'output',
                'publishable' => true, 'orderable' => true, 'label' => 'title', 'columns' => ['type', 'venue', 'date'],
                'fields' => [
                    $t('title', 'Title', 'text', ['required' => true, 'max' => 300]),
                    $f('type', 'Type', 'select', ['options' => Fields::options(['publication', 'poster', 'presentation', 'report', 'software', 'dataset', 'other'])]),
                    $f('authors', 'Authors'),
                    $f('venue', 'Venue'),
                    $f('date', 'Date', 'date', $date),
                    $t('note', 'Note', 'textarea', ['help' => 'For instance, that a talk presented other researchers’ work.']),
                    $f('url', 'Link', 'url'),
                    $t('url_label', 'Label of the link'),
                    $f('doi', 'DOI'),
                    $t('abstract', 'Abstract', 'markdown'),
                    $f('research_item_id', 'Related research', 'relation', ['source' => 'research_items']),
                    $f('organisation_id', 'Related organisation', 'relation', ['source' => 'organisations']),
                    $pillars,
                ],
            ],
            'organisations' => [
                'model' => Models\Organisation::class, 'title' => 'Institutions, labs and teams', 'singular' => 'organisation',
                'publishable' => true, 'orderable' => true, 'label' => 'name', 'columns' => ['kind', 'affiliated'],
                'fields' => [
                    $f('name', 'Name', 'text', ['required' => true, 'max' => 160]),
                    $f('slug', 'Address slug', 'slug'),
                    $f('long_name', 'Full name'),
                    $f('kind', 'Kind', 'select', ['options' => Fields::options(['university', 'laboratory', 'team', 'school', 'company', 'other'])]),
                    $f('affiliated', 'I am or was there', 'boolean', ['default' => true, 'help' => 'Only these are listed as your affiliations. Untick for a partner of a team.']),
                    $t('relation', 'What I am or was there'),
                    $t('note', 'Note', 'textarea'),
                    $f('lead', 'Led by'),
                    $f('parent_id', 'Part of', 'relation', ['source' => 'organisations']),
                    $p('partner_ids', 'Partner institutions', 'partners', 'organisations'),
                    $f('url', 'Website', 'url'),
                    $t('url_label', 'Label of the website link'),
                ],
            ],
            'people' => [
                'model' => Models\Person::class, 'title' => 'People', 'singular' => 'person',
                'publishable' => false, 'orderable' => true, 'label' => 'name', 'columns' => ['url'],
                'note' => 'A person appears on the site only through a published research activity.',
                'fields' => [
                    $f('name', 'Name', 'text', ['required' => true, 'max' => 160]),
                    $t('title', 'Position or title'),
                    $f('url', 'Page', 'url'),
                ],
            ],
            'involvements' => [
                'model' => Models\Involvement::class, 'title' => 'Community and events', 'singular' => 'involvement',
                'publishable' => true, 'orderable' => true, 'label' => 'role', 'columns' => ['date'],
                'note' => 'Talks, committees and attendance. None of this is counted as research.',
                'fields' => [
                    $t('role', 'Role', 'text', ['required' => true]),
                    $t('what', 'Event or organisation', 'textarea'),
                    $t('period', 'When, as shown'),
                    $f('date', 'Date', 'date', $date),
                    $f('url', 'Proof or link', 'url'),
                    $f('organisation_id', 'Related organisation', 'relation', ['source' => 'organisations']),
                ],
            ],
            'certifications' => [
                'model' => Models\Certification::class, 'title' => 'Certifications', 'singular' => 'certification',
                'publishable' => true, 'orderable' => true, 'label' => 'official_name', 'columns' => ['issuer', 'issue_date', 'kind'],
                'path' => 'certifications',
                'fields' => [
                    $f('official_name', 'Official name', 'text', ['required' => true, 'help' => 'Exactly as the issuer writes it. It is never translated.']),
                    $slug,
                    $f('issuer', 'Issuing organisation', 'text', ['help' => 'Leave empty rather than guess.']),
                    $f('kind', 'Kind of achievement', 'select', ['options' => Fields::options(['certification' => 'Certification (assessed credential)', 'course' => 'Course completion', 'learning_path' => 'Learning path completion'])]),
                    $t('kind_label', 'Kind as shown', 'text', ['help' => 'For example “Certificate of Accomplishment”.']),
                    $f('completion_confirmed', 'I have completed this and obtained it', 'boolean', ['help' => 'Required before publishing. Leave unticked for anything still in progress.']),
                    $f('issue_date', 'Date of completion or issue', 'date', $date),
                    $f('expiry_date', 'Expiry date', 'date', $date),
                    $f('credential_id', 'Credential ID'),
                    $f('verification_url', 'Link to the certificate', 'url'),
                    $f('image_id', 'Certificate image or badge', 'media', ['kind' => 'image']),
                    $f('document_id', 'Certificate document (PDF)', 'media', ['kind' => 'document']),
                    $t('title', 'Translated or descriptive title', 'text', ['help' => 'Optional line shown under the official name.']),
                    $t('category', 'Theme', 'text', ['help' => 'Used to filter, e.g. Data integration.']),
                    $t('description', 'Description', 'textarea'),
                    $t('outcomes', 'Learning outcomes', 'markdown'),
                    $skills,
                    $pillars,
                    ...$seo,
                ],
            ],
            'achievements' => [
                'model' => Models\Achievement::class, 'title' => 'Achievements', 'singular' => 'achievement',
                'publishable' => true, 'orderable' => true, 'prepend' => true, 'note' => self::BY_DATE, 'label' => 'title', 'columns' => ['kind', 'issuer', 'date'],
                'fields' => [
                    $t('title', 'Title', 'text', ['required' => true]),
                    $f('kind', 'Kind', 'select', ['options' => Fields::options(['award', 'distinction', 'competition', 'event'])]),
                    $f('rank', 'Place obtained', 'number', ['min' => 0, 'max' => 9999, 'help' => '0 when there is no ranking.']),
                    $t('scope', 'Out of what', 'text', ['help' => 'For example “out of 15 finalist teams”.']),
                    $f('issuer', 'Organiser or issuer'),
                    $f('date', 'Date', 'date', $date),
                    $f('end_date', 'End date', 'date', $date),
                    $t('description', 'Description', 'textarea'),
                    $links,
                    $f('url', 'Main link', 'url'),
                    $f('image_id', 'Image', 'media', ['kind' => 'image']),
                    $pillars,
                ],
            ],
            'story-chapters' => [
                'model' => Models\StoryChapter::class, 'title' => 'Beyond the CV', 'singular' => 'chapter',
                'publishable' => true, 'orderable' => true, 'label' => 'title', 'columns' => ['notes'], 'publish_requires' => ['body'],
                'fields' => [
                    $t('title', 'Title', 'text', ['required' => true]),
                    $t('body', 'Text', 'markdown'),
                    $f('image_id', 'Photograph', 'media', ['kind' => 'image']),
                    $f('notes', 'Private notes (never published)', 'textarea', ['max' => 2000]),
                ],
            ],
            'documents' => [
                'model' => Models\Document::class, 'title' => 'CV and documents', 'singular' => 'document',
                'publishable' => true, 'orderable' => true, 'label' => 'title', 'columns' => ['purpose', 'visible'], 'publish_requires' => ['file_id'],
                'note' => 'A file is downloadable only when its document is published and visible.',
                'fields' => [
                    $t('title', 'Public name', 'text', ['required' => true]),
                    $f('purpose', 'Purpose', 'select', ['options' => Fields::options(['cv' => 'CV', 'other' => 'Other document'])]),
                    $f('file_id', 'File (PDF)', 'media', ['kind' => 'document']),
                    $f('visible', 'Offer it for download', 'boolean'),
                ],
            ],
            'pillars' => [
                'model' => Models\Pillar::class, 'title' => 'Home: three pillars', 'singular' => 'pillar',
                'publishable' => false, 'orderable' => true, 'label' => 'title', 'columns' => ['key', 'visible'], 'fixed' => true,
                'fields' => [
                    $t('title', 'Title', 'text', ['required' => true, 'max' => 40]),
                    $t('short_title', 'Short title', 'text', ['max' => 20]),
                    $t('summary', 'One sentence', 'textarea'),
                    $t('verbs', 'Three verbs', 'text', ['max' => 60]),
                    $f('photo_id', 'Photograph on the home stage (background removed)', 'media', ['kind' => 'image']),
                    $f('feature_kind', 'Panel beside the photograph', 'select', ['options' => Fields::options(['text' => 'A sentence and a link', 'project' => 'A project', 'skills' => 'A list of tools'])]),
                    $t('feature_label', 'Panel: small heading'),
                    $t('feature_text', 'Panel: sentence', 'textarea', ['showIf' => ['feature_kind', 'text']]),
                    $t('feature_note', 'Panel: line under it'),
                    $f('feature_project_id', 'Panel: project', 'relation', ['source' => 'projects', 'showIf' => ['feature_kind', 'project']]),
                    $f('feature_skill_category_id', 'Panel: tool category', 'relation', ['source' => 'skill_categories', 'showIf' => ['feature_kind', 'skills']]),
                    $f('feature_url', 'Panel: link', 'url', ['showIf' => ['feature_kind', 'text']]),
                    $f('visible', 'Visible', 'boolean', ['default' => true]),
                ],
            ],
            'skills' => [
                'model' => Models\Skill::class, 'title' => 'Skills and tools', 'singular' => 'skill',
                'publishable' => false, 'orderable' => true, 'label' => 'name', 'columns' => ['kind', 'visible'],
                'fields' => [
                    $f('name', 'Name', 'text', ['required' => true, 'max' => 60]),
                    $f('kind', 'Kind', 'select', ['options' => Fields::options(['tool', 'technology', 'language', 'method', 'competence'])]),
                    $f('skill_category_id', 'Category (leave empty to keep it out of the toolbox)', 'relation', ['source' => 'skill_categories']),
                    $f('logo_key', 'Bundled logo', 'select', ['options' => Fields::options(Logos::options())]),
                    $f('logo_id', 'Or an uploaded logo', 'media', ['kind' => 'image']),
                    $t('description', 'Description', 'textarea'),
                    $f('url', 'Link', 'url'),
                    $f('visible', 'Visible on the site', 'boolean', ['default' => true]),
                ],
            ],
            'skill-categories' => [
                'model' => Models\SkillCategory::class, 'title' => 'Skill categories', 'singular' => 'skill category',
                'publishable' => false, 'orderable' => true, 'label' => 'name', 'columns' => ['slug', 'pillar'],
                'fields' => [
                    $t('name', 'Name', 'text', ['required' => true]), $slug,
                    $f('pillar', 'Pillar', 'select', ['options' => Fields::options(['' => 'None', 'software' => 'Software', 'data' => 'Data & AI', 'research' => 'Research'])]),
                ],
            ],
            'project-categories' => [
                'model' => Models\ProjectCategory::class, 'title' => 'Project categories', 'singular' => 'project category',
                'publishable' => false, 'orderable' => true, 'label' => 'name', 'columns' => ['slug'],
                'fields' => [$t('name', 'Name', 'text', ['required' => true]), $slug],
            ],
            'social-links' => [
                'model' => Models\SocialLink::class, 'title' => 'Links and contact channels', 'singular' => 'link',
                'publishable' => false, 'orderable' => true, 'label' => 'label', 'columns' => ['url', 'visible'],
                'fields' => [
                    $f('label', 'Label', 'text', ['required' => true, 'max' => 40]),
                    $f('kind', 'Kind', 'select', ['options' => Fields::options(['github' => 'GitHub', 'linkedin' => 'LinkedIn', 'website' => 'Website', 'other' => 'Other'])]),
                    $f('url', 'Address', 'url', ['required' => true]),
                    $f('visible', 'Visible on the site', 'boolean', ['default' => true]),
                ],
            ],
            'navigation' => [
                'model' => Models\NavigationItem::class, 'title' => 'Navigation and footer', 'singular' => 'navigation item',
                'publishable' => false, 'orderable' => true, 'label' => 'label', 'columns' => ['type', 'visible'],
                'fields' => [
                    $t('label', 'Label', 'text', ['required' => true, 'max' => 24]),
                    $f('type', 'Links to', 'select', ['options' => Fields::options(['route' => 'A built-in section', 'page' => 'A custom page', 'external' => 'An external address'])]),
                    $f('route', 'Section', 'select', ['showIf' => ['type', 'route'], 'options' => Fields::options(self::ROUTES)]),
                    $f('page_id', 'Page', 'relation', ['source' => 'pages', 'showIf' => ['type', 'page']]),
                    $f('url', 'External address', 'url', ['showIf' => ['type', 'external']]),
                    $f('parent_id', 'Show under (sub-menu)', 'relation', ['source' => 'navigation_items']),
                    $f('in_header', 'In the main menu', 'boolean', ['default' => true]),
                    $f('in_footer', 'In the footer', 'boolean'),
                    $f('visible', 'Visible', 'boolean', ['default' => true]),
                ],
            ],
        ];
    }

    public static function profile(): array
    {
        $f = fn (...$a) => Fields::make(...$a);
        $t = fn (...$a) => Fields::tr(...$a);

        return [
            $f('name', 'Name', 'text', ['required' => true]),
            $f('brand_mark', 'Initials in the menu', 'text', ['max' => 4]),
            $t('headline', 'Professional headline'),
            $t('positioning', 'Positioning sentence', 'textarea', ['help' => 'Shown on the home page.']),
            $t('summary', 'Short presentation', 'textarea'),
            $t('biography', 'Longer presentation', 'markdown'),
            $t('availability', 'What you are looking for'),
            $t('strengths', 'How you work', 'textarea'),
            $t('motto', 'Motto'),
            $t('languages', 'Languages'),
            $f('soft_skills', 'Interpersonal skills', 'list', ['item' => 'skill', 'fields' => [$t('text', 'Skill', 'text', ['required' => true])]]),
            $f('photo_id', 'Portrait', 'media', ['kind' => 'image']),
            $t('location', 'Location', 'text', ['help' => 'City and country only. Never a street address.']),
            $f('show_location', 'Show the location publicly', 'boolean', ['default' => true]),
            $f('email', 'Professional email', 'email'),
            $f('show_email', 'Show the email address publicly', 'boolean'),
        ];
    }

    public static function settings(): array
    {
        $f = fn (...$a) => Fields::make(...$a);
        $t = fn (...$a) => Fields::tr(...$a);
        $fields = [
            $f('site_name', 'Site name', 'text', ['required' => true]),
            $t('seo_description', 'Default description for search and sharing', 'textarea'),
            $f('og_image_id', 'Default sharing image', 'media', ['kind' => 'image']),
            $t('copyright', 'Copyright line'),
            $f('french_enabled', 'Offer the French version', 'boolean'),
        ];
        foreach (self::SECTIONS as $section) {
            $label = self::ROUTES[$section];
            array_push(
                $fields,
                $f("visible_$section", "$label: page visible", 'boolean', ['group' => $label]),
                $t("title_$section", "$label: heading", 'text', ['group' => $label]),
                $t("intro_$section", "$label: introduction", 'textarea', ['group' => $label]),
                $t("seo_title_$section", "$label: search engine title", 'text', ['group' => $label]),
                $t("seo_description_$section", "$label: search engine description", 'textarea', ['group' => $label]),
            );
        }

        return $fields;
    }
}
