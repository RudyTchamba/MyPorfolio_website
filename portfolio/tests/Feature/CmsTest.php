<?php

namespace Tests\Feature;

use App\Content\Resources;
use App\Models;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\RateLimiter;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/** The life of content in the dashboard, and what of it reaches the public site. */
class CmsTest extends TestCase
{
    private function create(string $resource, array $values): int
    {
        $this->post("/admin/content/$resource", ['values' => $values])->assertSessionHasNoErrors();

        return (int) Resources::get($resource)['model']::query()->max('id');
    }

    private function project(string $slug, array $values = []): int
    {
        return $this->create('projects', $values + [
            'title' => ['en' => ucfirst($slug)], 'slug' => $slug, 'summary' => ['en' => 'What it does.'],
            'type' => 'software', 'work_status' => 'completed', 'pillars' => ['software'],
        ]);
    }

    private function publicSlugs(): array
    {
        return array_column($this->get('/projects')->inertiaProps('projects'), 'slug');
    }

    public function test_a_project_is_created_edited_published_reordered_archived_and_deleted(): void
    {
        $this->admin();
        $id = $this->project('first');
        $this->assertNotContains('first', $this->publicSlugs());

        $this->post("/admin/content/projects/$id/publish")->assertSessionHasNoErrors();
        $this->assertContains('first', $this->publicSlugs());

        $values = Models\Project::find($id)->values();
        $this->put("/admin/content/projects/$id", ['values' => ['title' => ['en' => 'Edited']] + $values])->assertSessionHasNoErrors();
        $this->get('/projects/first')->assertInertia(fn (Assert $p) => $p->where('project.title', 'First'));
        $this->post("/admin/content/projects/$id/publish");
        $this->get('/projects/first')->assertInertia(fn (Assert $p) => $p->where('project.title', 'Edited'));

        $order = Models\Project::query()->ordered()->pluck('id')->reject(fn ($x) => $x === $id)->prepend($id)->values()->all();
        $this->post('/admin/content/projects/reorder', ['ids' => $order])->assertSessionHasNoErrors();
        $this->assertSame('first', $this->publicSlugs()[0]);

        $this->post("/admin/content/projects/$id/archive");
        $this->get('/projects/first')->assertNotFound();
        $this->delete("/admin/content/projects/$id");
        $this->assertNull(Models\Project::find($id));
    }

    public function test_bulk_actions_publish_report_refusals_and_delete(): void
    {
        $this->admin();
        $ready = $this->project('ready');
        $unready = $this->project('unready', ['summary' => ['en' => '']]);

        $this->post('/admin/content/projects/bulk', ['ids' => [$ready, $unready], 'action' => 'publish'])
            ->assertSessionHasErrors('bulk')->assertSessionHas('status', '1 record published.');
        $this->assertSame(['ready'], array_values(array_intersect($this->publicSlugs(), ['ready', 'unready'])));

        $this->post('/admin/content/projects/bulk', ['ids' => [$ready], 'action' => 'unpublish']);
        $this->assertNotContains('ready', $this->publicSlugs());
        $this->post('/admin/content/projects/bulk', ['ids' => [$ready, $unready], 'action' => 'delete'])->assertSessionHas('status', '2 records deleted.');
        $this->assertSame(0, Models\Project::whereKey([$ready, $unready])->count());

        $this->post('/admin/content/projects/bulk', ['ids' => [1], 'action' => 'drop'])->assertSessionHasErrors('action');
        $this->post('/admin/content/pillars/bulk', ['ids' => [1], 'action' => 'delete'])->assertNotFound();
    }

    public function test_the_dashboard_search_finds_records_and_is_private(): void
    {
        $this->admin()->project('needle-project');
        $this->getJson('/admin/search.json')->assertOk()->assertJsonFragment(['label' => 'Needle-project', 'hint' => 'project']);

        auth()->logout();
        $this->getJson('/admin/search.json')->assertUnauthorized();
    }

    public function test_research_links_places_and_people_and_hides_the_unpublished_ones(): void
    {
        $this->admin();
        $lab = $this->create('organisations', ['name' => 'Test Lab', 'slug' => 'test-lab', 'kind' => 'laboratory', 'affiliated' => true]);
        $hidden = $this->create('organisations', ['name' => 'Unannounced Team', 'slug' => 'unannounced', 'kind' => 'team', 'affiliated' => true]);
        $this->post("/admin/content/organisations/$lab/publish")->assertSessionHasNoErrors();
        $person = $this->create('people', ['name' => 'Ada Example']);

        $id = $this->create('research', [
            'title' => ['en' => 'A study'], 'slug' => 'a-study', 'summary' => ['en' => 'A question.'], 'kind' => 'investigation', 'work_status' => 'ongoing',
            'organisation_ids' => [$lab, $hidden], 'people' => [['person_id' => $person, 'role' => ['en' => 'Supervisor']]],
        ]);
        $this->post("/admin/content/research/$id/publish")->assertSessionHasNoErrors();

        $this->get('/research/a-study')->assertInertia(fn (Assert $p) => $p
            ->where('entry.where', fn ($where) => collect($where)->pluck('name')->all() === ['Test Lab'])
            ->where('entry.people.0.name', 'Ada Example')->where('entry.people.0.role', 'Supervisor')
            // Being somewhere is not a contribution: nothing is filled in on the owner's behalf.
            ->where('entry.contributions', []));
        $this->get('/research/at/test-lab')->assertInertia(fn (Assert $p) => $p->where('research.0.slug', 'a-study'));
        $this->get('/research/at/unannounced')->assertNotFound();
        $this->assertStringNotContainsString('Unannounced Team', json_encode($this->get('/research')->inertiaProps()));
    }

    public function test_education_and_experience_stay_separate_and_the_masters_is_not_completed(): void
    {
        $experience = $this->get('/experience')->inertiaProps('page');
        $education = $this->get('/education')->inertiaProps('page');

        $this->assertSame(count($experience['jobs']), $education['experienceCount']);
        $this->assertSame(count($education['items']), $experience['educationCount']);
        $masters = collect($education['items'])->first(fn ($e) => str_contains($e['degree'], 'Master'));
        $this->assertTrue($masters['ongoing']);
    }

    public function test_the_menu_and_footer_follow_the_navigation_screen(): void
    {
        $this->admin();
        $parent = $this->create('navigation', ['label' => ['en' => 'Elsewhere'], 'type' => 'external', 'url' => 'https://example.test', 'in_header' => true, 'visible' => true]);
        $this->create('navigation', ['label' => ['en' => 'Deeper'], 'type' => 'external', 'url' => 'https://example.test/deeper', 'in_header' => true, 'in_footer' => true, 'parent_id' => $parent, 'visible' => true]);
        $this->create('navigation', ['label' => ['en' => 'Secret'], 'type' => 'external', 'url' => 'https://example.test/secret', 'in_header' => true, 'visible' => false]);

        $site = $this->get('/')->inertiaProps('site');
        $item = collect($site['nav'])->firstWhere('label', 'Elsewhere');
        $this->assertSame(['Deeper'], array_column($item['children'], 'label'));
        $this->assertContains('Deeper', array_column($site['footer'], 'label'));
        $this->assertStringNotContainsString('Secret', json_encode($site));
    }

    public function test_a_cv_is_downloadable_only_while_published_and_visible(): void
    {
        $this->admin();
        $media = $this->post('/admin/media', ['file' => UploadedFile::fake()->createWithContent('cv.pdf', "%PDF-1.4\n%%EOF\n")], ['Accept' => 'application/json'])
            ->assertCreated()->json();
        $id = $this->create('documents', ['title' => ['en' => 'My CV'], 'purpose' => 'cv', 'file_id' => $media['id'], 'visible' => true]);

        $this->assertSame([], $this->get('/')->inertiaProps('site.documents'));
        auth()->logout();
        $this->get($media['url'])->assertNotFound();

        $this->admin()->post("/admin/content/documents/$id/publish")->assertSessionHasNoErrors();
        $this->assertSame('My CV', $this->get('/')->inertiaProps('site.documents.0.title'));
        auth()->logout();
        $this->get($media['url'])->assertOk();

        $values = Models\Document::find($id)->values();
        $this->admin()->put("/admin/content/documents/$id", ['values' => ['visible' => false] + $values]);
        $this->post("/admin/content/documents/$id/publish");
        auth()->logout();
        $this->get($media['url'])->assertNotFound();
    }

    public function test_a_file_can_be_described_replaced_and_traced(): void
    {
        $this->admin();
        $media = $this->post('/admin/media', ['file' => UploadedFile::fake()->image('one.png', 800, 600)], ['Accept' => 'application/json'])->assertCreated()->json();
        $id = $media['id'];

        $this->put("/admin/media/$id", ['alt' => ['en' => 'Alt'], 'caption' => ['fr' => 'Légende'], 'focus' => '20% 80%', 'cutout' => true])->assertSessionHasNoErrors();
        $this->put("/admin/media/$id", ['focus' => 'url(x)'])->assertSessionHasErrors('focus');
        $this->getJson("/admin/media/$id/usage")->assertExactJson([]);

        $this->project('pictured', ['cover_id' => $id]);
        $this->assertNotEmpty($this->getJson("/admin/media/$id/usage")->json());

        $this->post("/admin/media/$id/replace", ['file' => UploadedFile::fake()->createWithContent('bad.png', '<?php')], ['Accept' => 'application/json'])->assertStatus(422);
        $this->post("/admin/media/$id/replace", ['file' => UploadedFile::fake()->image('two.png', 400, 300)], ['Accept' => 'application/json'])
            ->assertOk()->assertJson(['id' => $id, 'width' => 400]);
    }

    public function test_private_notes_messages_and_hidden_contacts_never_reach_a_visitor(): void
    {
        Models\Profile::current()->update(['email' => 'private@example.test', 'show_email' => false]);
        Models\ContactMessage::create(['name' => 'Sender', 'email' => 'sender@example.test', 'message' => 'Private words.', 'locale' => 'en']);
        $notes = Models\StoryChapter::query()->whereNotNull('notes')->pluck('notes')->filter();
        $this->assertNotEmpty($notes);

        foreach (['/', '/about', '/projects', '/experience', '/education', '/research', '/certifications', '/achievements', '/contact'] as $path) {
            $props = json_encode($this->get($path)->assertOk()->inertiaProps(), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            foreach (['private@example.test', 'sender@example.test', 'Private words.', ...$notes] as $secret) {
                $this->assertStringNotContainsString($secret, $props, $path);
            }
        }
    }

    public function test_a_custom_page_carries_its_own_search_texts(): void
    {
        $this->admin()->post('/admin/pages', ['title' => 'Talks', 'slug' => 'talks']);
        $page = Models\Page::where('slug', 'talks')->sole();
        $this->put("/admin/pages/{$page->id}", [
            'title' => ['en' => 'Talks'], 'slug' => 'talks', 'blocks' => [],
            'seo_title' => ['en' => 'Talks and slides'], 'seo_description' => ['en' => 'What was presented.'],
        ])->assertSessionHasNoErrors();
        $this->post("/admin/pages/{$page->id}/publish");

        $this->get('/talks')->assertInertia(fn (Assert $p) => $p->where('meta.title', 'Talks and slides')->where('meta.description', 'What was presented.'));
    }

    public function test_the_overview_counts_real_records(): void
    {
        $this->admin()->project('waiting');
        $props = $this->get('/admin')->assertOk()->inertiaProps();

        $projects = collect($props['collections'])->firstWhere('key', 'projects');
        $this->assertSame(Models\Project::where('status', 'published')->count(), $projects['published']);
        $this->assertSame(Models\Project::where('status', 'draft')->count(), $projects['drafts']);
        $this->assertContains('Waiting', array_column($props['pending'], 'label'));
    }

    public function test_a_hidden_page_takes_its_entries_and_files_with_it(): void
    {
        $this->admin();
        $media = $this->post('/admin/media', ['file' => UploadedFile::fake()->image('badge.png', 800, 600)], ['Accept' => 'application/json'])->assertCreated()->json();
        $this->create('certifications', ['official_name' => 'Shown', 'slug' => 'shown', 'kind' => 'course', 'completion_confirmed' => true, 'image_id' => $media['id']]);
        $this->post('/admin/content/certifications/'.Models\Certification::where('slug', 'shown')->value('id').'/publish');
        $this->assertTrue(Models\Media::find($media['id'])->is_public);

        $values = Models\Setting::current()->values();
        $this->put('/admin/settings', ['values' => ['visible_certifications' => false] + $values])->assertSessionHasNoErrors();
        $this->assertFalse(Models\Media::find($media['id'])->is_public);
    }

    public function test_a_field_takes_only_the_kind_of_file_it_is_made_for(): void
    {
        $this->admin();
        $pdf = $this->post('/admin/media', ['file' => UploadedFile::fake()->createWithContent('cv.pdf', "%PDF-1.4\n%%EOF\n")], ['Accept' => 'application/json'])->json();

        $this->post('/admin/content/projects', ['values' => ['title' => ['en' => 'X'], 'slug' => 'x', 'cover_id' => $pdf['id']]])->assertSessionHasErrors('cover_id');
        $this->post('/admin/content/projects', ['values' => ['title' => ['en' => 'X'], 'slug' => 'x', 'gallery' => [$pdf['id']]]])->assertSessionHasErrors('gallery.0');
    }

    public function test_guessing_from_many_addresses_does_not_shut_the_owner_out(): void
    {
        Models\User::create(['name' => 'Administrator', 'email' => 'owner@example.test', 'password' => 'a-long-test-password']);
        foreach (range(1, 101) as $ignored) {
            RateLimiter::hit('login:all', 900);
        }

        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.9'])
            ->post('/admin/login', ['email' => 'owner@example.test', 'password' => 'a-long-test-password'])->assertRedirect('/admin');
        $this->assertAuthenticated();
    }
}
