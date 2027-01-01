<?php

namespace Tests\Feature;

use App\Models;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PublicSiteTest extends TestCase
{
    public function test_every_public_page_renders_in_both_languages(): void
    {
        $paths = ['/', '/about', '/projects', '/experience', '/research', '/research/cost-sensitive-credit-scoring', '/research/at/mlns2', '/education', '/certifications', '/certifications/talend-di-etl', '/achievements', '/contact', '/projects/alerte'];
        foreach ($paths as $path) {
            $this->get($path)->assertOk();
            $this->get($path === '/' ? '/fr' : "/fr$path")->assertOk();
        }
        $this->get('/nothing-here')->assertNotFound();
        $this->get('/sitemap.xml')->assertOk()->assertSee('/certifications');
        $this->get('/robots.txt')->assertSee('Disallow: /admin');
    }

    public function test_drafts_are_not_public(): void
    {
        $project = Models\Project::where('slug', 'alerte')->sole();
        $published = Models\Project::where('status', 'published')->count();
        $project->update(['status' => 'draft', 'published' => null]);

        $this->get('/projects')->assertInertia(fn (Assert $page) => $page->has('projects', $published - 1));
        $this->get('/projects/alerte')->assertNotFound();
        $this->get('/sitemap.xml')->assertDontSee('/projects/alerte');
        $this->get('/')->assertDontSee('/projects/alerte');
    }

    public function test_every_seeded_certification_is_one_the_owner_listed_as_completed(): void
    {
        $listed = array_column((require database_path('seeders/content.php'))['certifications'], 'slug');

        $this->assertEqualsCanonicalizing($listed, Models\Certification::pluck('slug')->all());
    }

    public function test_french_is_served_and_missing_translations_are_reported(): void
    {
        $project = Models\Project::where('slug', 'latex-codet5p')->sole();
        $title = $project->published['title'];
        $this->assertNotSame($title['fr'], $title['en']);
        $this->get('/fr/projects')->assertInertia(fn (Assert $page) => $page
            ->where('site.locale', 'fr')->where('projects.1.title', $title['fr']));

        $project->update(['published' => ['title' => ['en' => 'English only']] + $project->published]);
        $this->get('/fr/projects')->assertInertia(fn (Assert $page) => $page->where('projects.1.title', 'English only')->where('untranslated', true));
    }

    public function test_french_can_be_switched_off(): void
    {
        Models\Setting::current()->update(['french_enabled' => false]);
        $this->get('/fr')->assertNotFound();
        $this->get('/')->assertInertia(fn (Assert $page) => $page->where('site.alternate', null));
    }

    public function test_the_navigation_preference_comes_from_the_cookie_and_only_two_values_are_accepted(): void
    {
        $this->get('/')->assertSee('data-nav="horizontal"', false);
        $this->withUnencryptedCookie('nav_mode', 'vertical')->get('/')->assertSee('data-nav="vertical"', false);
        $this->withUnencryptedCookie('nav_mode', '"><script>')->get('/')->assertSee('data-nav="horizontal"', false);
    }

    public function test_a_hidden_section_disappears_from_the_menu_and_the_site(): void
    {
        $settings = Models\Setting::current();
        $sections = $settings->sections;
        $sections['certifications']['visible'] = false;
        $settings->update(['sections' => $sections]);

        $this->get('/certifications')->assertNotFound();
        $this->get('/')->assertInertia(fn (Assert $page) => $page->where('site.nav', fn ($nav) => ! collect($nav)->contains('key', 'certifications')));
    }

    public function test_the_email_address_stays_private_unless_allowed(): void
    {
        Models\Profile::current()->update(['email' => 'private@example.test', 'show_email' => false]);
        $this->get('/contact')->assertDontSee('private@example.test');
        Models\Profile::current()->update(['show_email' => true]);
        $this->get('/contact')->assertSee('private@example.test');
    }

    public function test_the_contact_form_validates_stores_and_limits(): void
    {
        $message = ['name' => 'Visitor', 'email' => 'visitor@example.test', 'subject' => 'Hello', 'message' => 'A message that is long enough.'];
        $this->post('/contact', ['email' => 'nope'])->assertSessionHasErrors(['name', 'email', 'message'])->assertSessionDoesntHaveErrors('subject');
        $this->post('/contact', $message)->assertSessionHas('sent');
        $this->post('/contact', $message + ['website' => 'http://spam.example'])->assertSessionHas('sent');
        $this->assertSame(1, Models\ContactMessage::count());
        $this->post('/contact', $message);
        $this->post('/contact', $message);
        $this->post('/contact', $message)->assertSessionHasErrors('form');
        $this->assertSame(3, Models\ContactMessage::count());
    }

    public function test_in_production_the_contact_form_stays_closed_until_switched_on_and_reviewed(): void
    {
        $message = ['name' => 'Visitor', 'email' => 'visitor@example.test', 'message' => 'A message that is long enough.'];
        $this->app->detectEnvironment(fn () => 'production');
        $this->withoutMiddleware(PreventRequestForgery::class);

        foreach ([[false, null], [true, null], [false, '2026-01-15'], [true, '2999-01-01'], [true, '2026-02-30']] as [$enabled, $review]) {
            config(['contact.enabled' => $enabled, 'contact.legal_review' => $review]);
            $this->post('/contact', $message)->assertForbidden();
            $this->get('/contact')->assertInertia(fn (Assert $page) => $page->where('formOpen', false));
        }
        $this->assertSame(0, Models\ContactMessage::count());

        config(['contact.enabled' => true, 'contact.legal_review' => '2026-01-15']);
        $this->post('/contact', $message)->assertSessionHas('sent');
        $this->assertSame(1, Models\ContactMessage::count());
    }
}
