<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Publishable tables keep the working copy in their columns and the public copy in `published`.
 * Public pages read `published` only.
 */
return new class extends Migration
{
    private const TABLES = [
        'media', 'profiles', 'settings', 'pillars', 'project_categories', 'skill_categories', 'skills',
        'projects', 'project_skill', 'experiences', 'educations', 'research_items', 'publications',
        'certifications', 'certification_skill', 'achievements', 'social_links', 'pages', 'page_templates',
        'navigation_items', 'contact_messages', 'activity_logs',
    ];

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
        $pillars = fn (Blueprint $t) => $t->jsonb('pillars')->default('[]');

        Schema::create('media', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->string('original_name');
            $t->string('mime', 60);
            $t->unsignedInteger('size');
            $t->unsignedInteger('width')->nullable();
            $t->unsignedInteger('height')->nullable();
            $t->jsonb('widths')->default('[]');
            $t->jsonb('alt')->nullable();
            $t->boolean('is_public')->default(false);
            $t->timestamps();
        });

        Schema::create('profiles', function (Blueprint $t) use ($media) {
            $t->id();
            $t->string('name')->default('');
            $t->jsonb('headline')->nullable();
            $t->jsonb('positioning')->nullable();
            $t->jsonb('biography')->nullable();
            $t->jsonb('location')->nullable();
            $t->string('email')->nullable();
            $t->boolean('show_email')->default(false);
            $media($t, 'photo_id');
            $media($t, 'cv_en_id');
            $media($t, 'cv_fr_id');
            $t->timestamps();
        });

        Schema::create('settings', function (Blueprint $t) use ($media) {
            $t->id();
            $t->string('site_name')->default('Portfolio');
            $t->jsonb('seo_description')->nullable();
            $media($t, 'og_image_id');
            $t->boolean('french_enabled')->default(true);
            $t->jsonb('sections')->default('{}');
            $t->timestamps();
        });

        Schema::create('pillars', function (Blueprint $t) use ($common) {
            $t->id();
            $t->string('key', 16)->unique();
            $t->jsonb('title');
            $t->jsonb('summary')->nullable();
            $common($t);
        });

        foreach (['project_categories', 'skill_categories'] as $name) {
            Schema::create($name, function (Blueprint $t) use ($common) {
                $t->id();
                $t->string('slug', 80)->unique();
                $t->jsonb('name');
                $common($t);
            });
        }

        Schema::create('skills', function (Blueprint $t) use ($common) {
            $t->id();
            $t->string('name', 60);
            $t->foreignId('skill_category_id')->nullable()->constrained()->nullOnDelete();
            $t->boolean('visible')->default(true);
            $common($t);
        });

        Schema::create('projects', function (Blueprint $t) use ($common, $publication, $media, $pillars) {
            $t->id();
            $t->string('slug', 80)->unique();
            $t->jsonb('title');
            $t->jsonb('summary')->nullable();
            $t->string('type', 20)->default('software');
            $t->string('work_status', 12)->default('ongoing');
            $t->foreignId('project_category_id')->nullable()->constrained()->nullOnDelete();
            $pillars($t);
            $t->boolean('featured')->default(false);
            $media($t, 'cover_id');
            $t->jsonb('gallery')->default('[]');
            $t->string('start_date', 10)->nullable();
            $t->string('end_date', 10)->nullable();
            foreach (['context', 'problem', 'objectives', 'responsibilities', 'decisions', 'architecture', 'implementation', 'results', 'lessons'] as $section) {
                $t->jsonb($section)->nullable();
            }
            $t->jsonb('collaborators')->default('[]');
            $t->string('repo_url', 500)->nullable();
            $t->string('demo_url', 500)->nullable();
            $publication($t);
            $common($t);
        });

        Schema::create('project_skill', function (Blueprint $t) {
            $t->foreignId('project_id')->constrained()->cascadeOnDelete();
            $t->foreignId('skill_id')->constrained()->cascadeOnDelete();
            $t->primary(['project_id', 'skill_id']);
        });

        Schema::create('experiences', function (Blueprint $t) use ($common, $publication, $pillars) {
            $t->id();
            $t->jsonb('role');
            $t->string('organisation');
            $t->string('location')->nullable();
            $t->string('start_date', 10)->nullable();
            $t->string('end_date', 10)->nullable();
            $t->boolean('current')->default(false);
            $t->jsonb('summary')->nullable();
            $t->jsonb('details')->nullable();
            $t->string('url', 500)->nullable();
            $pillars($t);
            $publication($t);
            $common($t);
        });

        Schema::create('educations', function (Blueprint $t) use ($common, $publication) {
            $t->id();
            $t->jsonb('degree');
            $t->string('institution');
            $t->string('location')->nullable();
            $t->string('start_date', 10)->nullable();
            $t->string('end_date', 10)->nullable();
            $t->boolean('current')->default(false);
            $t->jsonb('details')->nullable();
            $publication($t);
            $common($t);
        });

        Schema::create('research_items', function (Blueprint $t) use ($common, $publication, $pillars) {
            $t->id();
            $t->string('slug', 80)->unique();
            $t->jsonb('title');
            $t->string('kind', 16)->default('investigation');
            $t->string('work_status', 12)->default('ongoing');
            foreach (['summary', 'question', 'method', 'body', 'current_state'] as $section) {
                $t->jsonb($section)->nullable();
            }
            $t->string('url', 500)->nullable();
            $pillars($t);
            $publication($t);
            $common($t);
        });

        Schema::create('publications', function (Blueprint $t) use ($common, $publication, $pillars) {
            $t->id();
            $t->jsonb('title');
            $t->string('authors');
            $t->string('venue')->nullable();
            $t->string('date', 10)->nullable();
            $t->string('url', 500)->nullable();
            $t->string('doi')->nullable();
            $t->jsonb('abstract')->nullable();
            $t->foreignId('research_item_id')->nullable()->constrained()->nullOnDelete();
            $pillars($t);
            $publication($t);
            $common($t);
        });

        Schema::create('certifications', function (Blueprint $t) use ($common, $publication, $media, $pillars) {
            $t->id();
            $t->string('slug', 80)->unique();
            $t->string('official_name');
            $t->jsonb('title')->nullable();
            $t->string('issuer');
            $t->string('kind', 20)->default('certification');
            $t->boolean('completion_confirmed')->default(false);
            $t->string('issue_date', 10)->nullable();
            $t->string('expiry_date', 10)->nullable();
            $t->string('credential_id')->nullable();
            $t->string('verification_url', 500)->nullable();
            $t->jsonb('category')->nullable();
            $t->jsonb('description')->nullable();
            $t->jsonb('outcomes')->nullable();
            $media($t, 'image_id');
            $media($t, 'document_id');
            $pillars($t);
            $publication($t);
            $common($t);
        });

        Schema::create('certification_skill', function (Blueprint $t) {
            $t->foreignId('certification_id')->constrained()->cascadeOnDelete();
            $t->foreignId('skill_id')->constrained()->cascadeOnDelete();
            $t->primary(['certification_id', 'skill_id']);
        });

        Schema::create('achievements', function (Blueprint $t) use ($common, $publication, $media, $pillars) {
            $t->id();
            $t->jsonb('title');
            $t->string('kind', 16)->default('award');
            $t->string('issuer')->nullable();
            $t->string('date', 10)->nullable();
            $t->string('url', 500)->nullable();
            $t->jsonb('description')->nullable();
            $media($t, 'image_id');
            $pillars($t);
            $publication($t);
            $common($t);
        });

        Schema::create('social_links', function (Blueprint $t) use ($common) {
            $t->id();
            $t->string('label', 40);
            $t->string('url', 500);
            $t->boolean('visible')->default(true);
            $common($t);
        });

        Schema::create('pages', function (Blueprint $t) use ($publication) {
            $t->id();
            $t->string('slug', 80)->unique();
            $t->string('system', 16)->nullable()->unique();
            $t->jsonb('title');
            $t->jsonb('summary')->nullable();
            $t->jsonb('blocks')->default('[]');
            $publication($t);
            $t->timestamps();
        });

        Schema::create('page_templates', function (Blueprint $t) {
            $t->id();
            $t->string('name', 80);
            $t->string('description')->nullable();
            $t->jsonb('blocks')->default('[]');
            $t->timestamps();
        });

        Schema::create('navigation_items', function (Blueprint $t) use ($common) {
            $t->id();
            $t->jsonb('label');
            $t->string('type', 10)->default('route');
            $t->string('route', 20)->nullable();
            $t->foreignId('page_id')->nullable()->constrained()->cascadeOnDelete();
            $t->string('url', 500)->nullable();
            $t->boolean('visible')->default(true);
            $common($t);
        });

        Schema::create('contact_messages', function (Blueprint $t) {
            $t->id();
            $t->string('name', 80);
            $t->string('email', 160);
            $t->string('subject', 140);
            $t->text('message');
            $t->timestamp('read_at')->nullable();
            $t->timestamps();
        });

        Schema::create('activity_logs', function (Blueprint $t) {
            $t->id();
            $t->string('action', 20);
            $t->string('subject', 40);
            $t->string('label');
            $t->timestamp('created_at')->index();
        });
    }

    public function down(): void
    {
        foreach (array_reverse(self::TABLES) as $table) {
            Schema::dropIfExists($table);
        }
    }
};
