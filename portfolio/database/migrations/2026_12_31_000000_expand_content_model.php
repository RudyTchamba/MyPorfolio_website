<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Additive only: new tables, new columns, and two columns that become optional so that an incomplete
 * record can be saved as a draft. Nothing is dropped, so existing content is untouched.
 */
return new class extends Migration
{
    public function up(): void
    {
        $publication = function (Blueprint $t) {
            $t->string('status', 12)->default('draft')->index();
            $t->jsonb('published')->nullable();
            $t->timestamp('published_at')->nullable();
        };
        $common = function (Blueprint $t) {
            $t->unsignedInteger('position')->default(0);
            $t->timestamps();
        };
        $media = fn (Blueprint $t, string $column) => $t->foreignUuid($column)->nullable()->constrained('media')->nullOnDelete();
        $ref = fn (Blueprint $t, string $column, string $table) => $t->foreignId($column)->nullable()->constrained($table)->nullOnDelete();
        $json = function (Blueprint $t, string ...$columns) {
            foreach ($columns as $column) {
                $t->jsonb($column)->nullable();
            }
        };
        $lists = function (Blueprint $t, string ...$columns) {
            foreach ($columns as $column) {
                $t->jsonb($column)->default('[]');
            }
        };
        $seo = fn (Blueprint $t) => $json($t, 'seo_title', 'seo_description');
        $pivot = function (string $name, string $left, string $leftTable, string $right, string $rightTable, ?Closure $more = null) {
            Schema::create($name, function (Blueprint $t) use ($left, $leftTable, $right, $rightTable, $more) {
                $t->foreignId($left)->constrained($leftTable)->cascadeOnDelete();
                $t->foreignId($right)->constrained($rightTable)->cascadeOnDelete();
                $more?->__invoke($t);
                $t->unsignedSmallInteger('position')->default(0);
                $t->primary([$left, $right]);
                $t->index($right);
            });
        };

        // The existing skill pivots gain an order, like the new ones.
        foreach (['project_skill', 'certification_skill'] as $table) {
            Schema::table($table, fn (Blueprint $t) => $t->unsignedSmallInteger('position')->default(0));
        }

        Schema::create('organisations', function (Blueprint $t) use ($common, $publication, $json, $ref) {
            $t->id();
            $t->string('slug', 80)->unique();
            $t->string('name', 160);
            $t->string('long_name')->nullable();
            $t->string('kind', 16)->default('other');
            $json($t, 'relation', 'note', 'url_label');
            $t->string('lead', 160)->nullable();
            $t->string('url', 500)->nullable();
            $ref($t, 'parent_id', 'organisations');
            // Whether the owner is or was there: only these are listed as affiliations.
            $t->boolean('affiliated')->default(true);
            $publication($t);
            $common($t);
        });
        $pivot('organisation_partner', 'organisation_id', 'organisations', 'partner_id', 'organisations');

        Schema::create('people', function (Blueprint $t) use ($common, $json) {
            $t->id();
            $t->string('name', 160);
            $json($t, 'title');
            $t->string('url', 500)->nullable();
            $common($t);
        });

        Schema::table('research_items', function (Blueprint $t) use ($json, $lists, $media, $seo) {
            $json($t, 'short_title', 'nature', 'context', 'objective');
            $t->string('start_date', 10)->nullable();
            $t->string('end_date', 10)->nullable();
            $lists($t, 'questions', 'contributions', 'activities', 'methods', 'links');
            $t->string('title_lang', 2)->nullable();
            $t->string('figure', 16)->nullable();
            $media($t, 'image_id');
            $seo($t);
        });
        $pivot('research_organisation', 'research_item_id', 'research_items', 'organisation_id', 'organisations');
        $pivot('research_person', 'research_item_id', 'research_items', 'person_id', 'people', fn (Blueprint $t) => $t->jsonb('role')->nullable());
        $pivot('research_skill', 'research_item_id', 'research_items', 'skill_id', 'skills');

        // `publications` holds every scientific output: paper, poster, talk, report, software, dataset.
        Schema::table('publications', function (Blueprint $t) use ($json, $ref) {
            $t->string('type', 16)->default('publication');
            $json($t, 'note', 'url_label');
            $ref($t, 'organisation_id', 'organisations');
            $t->string('authors')->nullable()->change();
        });

        Schema::table('experiences', function (Blueprint $t) use ($lists, $ref) {
            $t->string('type', 16)->default('internship');
            $lists($t, 'highlights', 'gallery');
            $ref($t, 'research_item_id', 'research_items');
            $ref($t, 'project_id', 'projects');
        });
        $pivot('experience_skill', 'experience_id', 'experiences', 'skill_id', 'skills');

        Schema::table('educations', function (Blueprint $t) use ($json, $ref) {
            $json($t, 'field');
            $ref($t, 'research_item_id', 'research_items');
        });

        Schema::create('involvements', function (Blueprint $t) use ($common, $publication, $json, $ref) {
            $t->id();
            $t->jsonb('role');
            $json($t, 'what', 'period');
            $t->string('date', 10)->nullable();
            $t->string('url', 500)->nullable();
            $ref($t, 'organisation_id', 'organisations');
            $publication($t);
            $common($t);
        });

        Schema::create('story_chapters', function (Blueprint $t) use ($common, $publication, $json, $media) {
            $t->id();
            $t->jsonb('title');
            $json($t, 'body');
            $media($t, 'image_id');
            // Private reminders for the owner. Never part of a public response.
            $t->text('notes')->nullable();
            $publication($t);
            $common($t);
        });

        Schema::create('documents', function (Blueprint $t) use ($common, $publication, $media) {
            $t->id();
            $t->jsonb('title');
            $t->string('purpose', 12)->default('other');
            $media($t, 'file_id');
            $t->boolean('visible')->default(false);
            $publication($t);
            $common($t);
        });

        Schema::create('slug_redirects', function (Blueprint $t) {
            $t->id();
            $t->string('resource', 24);
            $t->string('old_slug', 80);
            $t->unsignedBigInteger('record_id');
            $t->timestamp('created_at');
            $t->unique(['resource', 'old_slug']);
        });

        Schema::table('projects', function (Blueprint $t) use ($json, $lists, $seo) {
            $t->string('mark', 16)->nullable();
            $json($t, 'type_label', 'features');
            $lists($t, 'highlights', 'links', 'illustration_steps');
            $t->string('illustration', 16)->nullable();
            $seo($t);
        });

        Schema::table('pillars', function (Blueprint $t) use ($json, $media, $ref) {
            $json($t, 'short_title', 'verbs', 'feature_label', 'feature_text', 'feature_note');
            $media($t, 'photo_id');
            $t->string('feature_kind', 10)->default('text');
            $ref($t, 'feature_project_id', 'projects');
            $ref($t, 'feature_skill_category_id', 'skill_categories');
            $t->string('feature_url', 500)->nullable();
            $t->boolean('visible')->default(true);
        });

        Schema::table('skill_categories', fn (Blueprint $t) => $t->string('pillar', 16)->nullable());
        Schema::table('skills', function (Blueprint $t) use ($json, $media) {
            $t->string('kind', 12)->default('tool');
            $t->string('logo_key', 40)->nullable();
            $media($t, 'logo_id');
            $json($t, 'description');
            $t->string('url', 500)->nullable();
        });

        Schema::table('certifications', function (Blueprint $t) use ($json, $seo) {
            $t->string('issuer')->nullable()->change();
            $json($t, 'kind_label');
            $seo($t);
        });

        Schema::table('achievements', function (Blueprint $t) use ($json, $lists) {
            $t->unsignedSmallInteger('rank')->nullable();
            $json($t, 'scope');
            $t->string('end_date', 10)->nullable();
            $lists($t, 'links');
        });

        Schema::table('profiles', function (Blueprint $t) use ($json, $lists) {
            $json($t, 'summary', 'availability', 'motto', 'strengths', 'languages');
            $lists($t, 'soft_skills');
            $t->boolean('show_location')->default(true);
            $t->string('brand_mark', 4)->nullable();
        });

        Schema::table('settings', function (Blueprint $t) use ($json, $lists) {
            $t->jsonb('copy')->default('{}');
            $lists($t, 'home_sections', 'about_gallery');
            $json($t, 'copyright');
        });

        Schema::table('media', function (Blueprint $t) use ($json) {
            $json($t, 'caption');
            $t->string('focus', 12)->nullable();
            // A photograph whose background was removed: it sits on a colour instead of filling a frame.
            $t->boolean('cutout')->default(false);
        });

        Schema::table('social_links', fn (Blueprint $t) => $t->string('kind', 12)->default('other'));

        Schema::table('navigation_items', function (Blueprint $t) {
            $t->foreignId('parent_id')->nullable()->constrained('navigation_items')->cascadeOnDelete();
            $t->boolean('in_header')->default(true);
            $t->boolean('in_footer')->default(false);
        });

        Schema::table('pages', fn (Blueprint $t) => $seo($t));

        Schema::table('contact_messages', function (Blueprint $t) {
            $t->string('subject', 140)->nullable()->change();
            $t->string('locale', 2)->default('en');
        });
    }

    public function down(): void
    {
        // Undoing this would delete content entered since. Restore a database backup instead.
        throw new RuntimeException('This migration is not reversible: restore a backup.');
    }
};
