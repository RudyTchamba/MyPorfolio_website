<?php

namespace Tests\Feature;

use App\Content\Resources;
use App\Models;
use Illuminate\Http\UploadedFile;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ContentTest extends TestCase
{
    private function certification(array $overrides = []): array
    {
        return $overrides + [
            'official_name' => 'Test Credential', 'slug' => 'test-credential', 'issuer' => 'Test Issuer',
            'kind' => 'certification', 'completion_confirmed' => true, 'issue_date' => '2026-05',
            'description' => ['en' => 'What was learned.', 'fr' => 'Ce qui a été appris.'],
        ];
    }

    private function created(): Models\Certification
    {
        return Models\Certification::where('slug', 'test-credential')->sole();
    }

    public function test_certification_workflow_from_creation_to_publication(): void
    {
        $seeded = Models\Certification::count();
        $this->admin()->post('/admin/content/certifications', ['values' => $this->certification()])->assertSessionHasNoErrors();
        $certification = $this->created();

        // New entries are private drafts.
        $this->assertSame('draft', $certification->status);
        auth()->logout();
        $this->get('/certifications/test-credential')->assertNotFound();
        $this->get('/certifications')->assertInertia(fn (Assert $page) => $page->has('certifications', $seeded));

        // Preview shows the draft to the owner only.
        $this->get("/admin/preview/certifications/{$certification->id}")->assertRedirect('/admin/login');
        $this->admin()->get("/admin/preview/certifications/{$certification->id}")
            ->assertInertia(fn (Assert $page) => $page->component('Public/Certification')->where('certification.name', 'Test Credential')->where('site.preview', true));

        $this->post("/admin/content/certifications/{$certification->id}/publish")->assertSessionHasNoErrors();
        $this->get('/fr/certifications/test-credential')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('certification.name', 'Test Credential')->where('certification.description', 'Ce qui a été appris.'));

        // Editing changes the draft, not the public page, until published again.
        $this->put("/admin/content/certifications/{$certification->id}", ['values' => $this->certification(['official_name' => 'Renamed'])]);
        $this->get('/certifications/test-credential')->assertInertia(fn (Assert $page) => $page->where('certification.name', 'Test Credential'));
        $this->assertTrue($certification->refresh()->hasUnpublishedChanges());

        $this->post("/admin/content/certifications/{$certification->id}/unpublish");
        $this->get('/certifications/test-credential')->assertNotFound();
        $this->delete("/admin/content/certifications/{$certification->id}");
        $this->assertSame($seeded, Models\Certification::count());
    }

    public function test_an_unconfirmed_certification_cannot_be_published(): void
    {
        $this->admin()->post('/admin/content/certifications', ['values' => $this->certification(['completion_confirmed' => false])]);
        $id = $this->created()->id;

        $this->post("/admin/content/certifications/$id/publish")->assertSessionHasErrors('completion_confirmed');
        $this->assertSame('draft', $this->created()->status);
    }

    public function test_validation_rejects_bad_input_and_ignores_unknown_fields(): void
    {
        $seeded = Models\Certification::count();
        $this->admin()->post('/admin/content/certifications', ['values' => $this->certification(['official_name' => '', 'verification_url' => 'javascript:alert(1)', 'issue_date' => 'May', 'slug' => 'Bad Slug'])])
            ->assertSessionHasErrors(['official_name', 'verification_url', 'issue_date', 'slug']);
        $this->assertSame($seeded, Models\Certification::count());

        $this->post('/admin/content/certifications', ['values' => $this->certification(['status' => 'published', 'published' => ['official_name' => 'Injected']])]);
        $this->assertSame('draft', $this->created()->status);
        $this->assertNull($this->created()->published);

        $this->post('/admin/content/certifications', ['values' => $this->certification()])->assertSessionHasErrors('slug');
    }

    public function test_certifications_can_be_reordered(): void
    {
        $this->admin()->post('/admin/content/certifications', ['values' => $this->certification()]);
        $this->post('/admin/content/certifications', ['values' => $this->certification(['official_name' => 'Second', 'slug' => 'second'])]);
        $ids = Models\Certification::query()->ordered()->pluck('id')->all();

        $this->post('/admin/content/certifications/reorder', ['ids' => array_reverse($ids)])->assertSessionHasNoErrors();
        $this->assertSame(array_reverse($ids), Models\Certification::query()->ordered()->pluck('id')->all());
    }

    public function test_every_collection_can_be_listed_and_opened(): void
    {
        $this->admin();
        foreach (Resources::all() as $key => $definition) {
            $this->get("/admin/content/$key")->assertOk();
            $this->get("/admin/content/$key/new")->assertStatus(empty($definition['fixed']) ? 200 : 404);
            if ($first = $definition['model']::first()) {
                $this->get("/admin/content/$key/{$first->id}")->assertOk();
                // Saving what the editor was given must succeed unchanged.
                $this->put("/admin/content/$key/{$first->id}", ['values' => $first->values()])->assertSessionHasNoErrors();
            }
        }
        foreach (['/admin', '/admin/profile', '/admin/settings', '/admin/media', '/admin/messages', '/admin/activity', '/admin/pages'] as $path) {
            $this->get($path)->assertOk();
        }
    }

    public function test_uploads_are_checked_by_content_and_stay_private_until_published(): void
    {
        $this->admin();
        $this->post('/admin/media', ['file' => UploadedFile::fake()->createWithContent('evil.png', '<?php echo 1;')], ['Accept' => 'application/json'])
            ->assertStatus(422);
        $this->post('/admin/media', ['file' => UploadedFile::fake()->createWithContent('fake.pdf', 'not a pdf')], ['Accept' => 'application/json'])
            ->assertStatus(422);

        $media = $this->post('/admin/media', ['file' => UploadedFile::fake()->image('badge.png', 1200, 800)], ['Accept' => 'application/json'])
            ->assertCreated()->json();
        $url = $media['url'];
        auth()->logout();
        $this->get($url)->assertNotFound();

        $this->admin()->post('/admin/content/certifications', ['values' => $this->certification(['image_id' => $media['id']])]);
        $id = $this->created()->id;
        $this->post("/admin/content/certifications/$id/publish");
        auth()->logout();
        $this->get($url)->assertOk()->assertHeader('Content-Type', 'image/webp');

        $this->admin()->delete("/admin/media/{$media['id']}")->assertSessionHasErrors('file');
        $this->post("/admin/content/certifications/$id/unpublish");
        auth()->logout();
        $this->get($url)->assertNotFound();
    }

    public function test_page_builder_publishes_only_on_request_and_rejects_unknown_blocks(): void
    {
        $this->admin()->post('/admin/pages', ['title' => 'Talks', 'slug' => 'talks'])->assertSessionHasNoErrors();
        $page = Models\Page::where('slug', 'talks')->first();
        $payload = ['title' => ['en' => 'Talks'], 'slug' => 'talks', 'blocks' => [['type' => 'richText', 'data' => ['body' => ['en' => 'Hello <script>alert(1)</script> [x](javascript:alert(1))']]]]];

        $this->put("/admin/pages/{$page->id}", ['title' => ['en' => 'Talks'], 'slug' => 'talks', 'blocks' => [['type' => 'html', 'data' => []]]])->assertSessionHasErrors('blocks.0.type');
        $this->put("/admin/pages/{$page->id}", ['slug' => 'projects', 'title' => ['en' => 'x'], 'blocks' => []])->assertSessionHasErrors('slug');
        $this->put("/admin/pages/{$page->id}", $payload)->assertSessionHasNoErrors();
        $this->get('/talks')->assertNotFound();

        $this->post("/admin/pages/{$page->id}/publish");
        $this->get('/talks')->assertInertia(fn (Assert $p) => $p->where('page.blocks.0.html', fn ($html) => ! str_contains($html, '<script') && ! str_contains($html, 'javascript:')));
        $this->get('/fr/talks')->assertOk();
    }

    public function test_profile_and_settings_save(): void
    {
        $this->admin();
        $values = Models\Setting::current()->values();
        $values['title_certifications'] = ['en' => 'Credentials', 'fr' => 'Titres'];
        $this->put('/admin/settings', ['values' => $values])->assertSessionHasNoErrors();
        $this->get('/fr/certifications')->assertInertia(fn (Assert $page) => $page->where('heading', 'Titres'));
        $this->put('/admin/profile', ['values' => ['name' => '']])->assertSessionHasErrors('name');
    }
}
