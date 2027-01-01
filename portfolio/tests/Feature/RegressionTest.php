<?php

namespace Tests\Feature;

use App\Models;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/** One test for each defect found in review, so none of them comes back. */
class RegressionTest extends TestCase
{
    private function page(string $slug): Models\Page
    {
        $this->post('/admin/pages', ['title' => ucfirst($slug), 'slug' => $slug])->assertSessionHasNoErrors();

        return Models\Page::where('slug', $slug)->sole();
    }

    private function savePage(Models\Page $page, string $slug, array $blocks = [])
    {
        return $this->put("/admin/pages/{$page->id}", ['title' => ['en' => 'Title'], 'slug' => $slug, 'blocks' => $blocks]);
    }

    private function project(array $overrides = []): Models\Project
    {
        $values = $overrides + ['title' => ['en' => 'A project'], 'slug' => 'a-project', 'summary' => ['en' => 'What it does.'], 'pillars' => ['software']];
        $this->post('/admin/content/projects', ['values' => $values])->assertSessionHasNoErrors();

        return Models\Project::where('slug', $values['slug'])->sole();
    }

    public function test_saving_a_new_page_address_does_not_take_the_published_page_down(): void
    {
        $this->admin();
        $page = $this->page('talks');
        $this->post("/admin/pages/{$page->id}/publish");
        $this->savePage($page, 'speaking')->assertSessionHasNoErrors();

        $this->get('/talks')->assertOk();
        $this->get('/speaking')->assertNotFound();

        $this->post("/admin/pages/{$page->id}/publish");
        $this->get('/speaking')->assertOk();
        // The address visitors may have kept now leads to the new one.
        $this->get('/talks')->assertRedirect('/speaking')->assertStatus(301);
    }

    public function test_an_address_still_used_by_a_published_copy_cannot_be_claimed(): void
    {
        $this->admin();
        $page = $this->page('talks');
        $this->post("/admin/pages/{$page->id}/publish");
        $this->savePage($page, 'speaking');
        $this->post('/admin/pages', ['title' => 'Other', 'slug' => 'talks'])->assertSessionHasErrors('slug');

        $project = $this->project();
        $this->post("/admin/content/projects/{$project->id}/publish");
        $this->put("/admin/content/projects/{$project->id}", ['values' => ['slug' => 'renamed'] + $project->values()])->assertSessionHasNoErrors();
        $this->post('/admin/content/projects', ['values' => ['title' => ['en' => 'Second'], 'slug' => 'a-project']])->assertSessionHasErrors('slug');

        // Once the new address is live, the old one is free again.
        $this->post("/admin/content/projects/{$project->id}/publish");
        $this->project(['title' => ['en' => 'Second'], 'slug' => 'a-project']);
    }

    public function test_discarding_edits_works_after_referenced_records_were_deleted(): void
    {
        $this->admin();
        $category = Models\ProjectCategory::create(['slug' => 'temporary', 'name' => ['en' => 'Temporary']]);
        $skill = Models\Skill::create(['name' => 'Temporary skill']);
        $project = $this->project(['project_category_id' => $category->id, 'skill_ids' => [$skill->id]]);
        $this->post("/admin/content/projects/{$project->id}/publish");
        $category->delete();
        $skill->delete();

        // A deletion elsewhere is not an edit of this entry.
        $this->assertFalse($project->refresh()->hasUnpublishedChanges());

        $this->put("/admin/content/projects/{$project->id}", ['values' => ['title' => ['en' => 'Changed']] + $project->values()]);
        $this->post("/admin/content/projects/{$project->id}/revert")->assertSessionHasNoErrors()->assertRedirect();

        $project->refresh();
        $this->assertSame('A project', $project->title['en']);
        $this->assertNull($project->project_category_id);
        $this->assertFalse($project->hasUnpublishedChanges());
    }

    public function test_a_deleted_project_does_not_block_the_page_that_showed_it(): void
    {
        $this->admin();
        $project = $this->project();
        $page = $this->page('work');
        $blocks = [['type' => 'projects', 'data' => ['mode' => 'selected', 'project_ids' => [$project->id], 'limit' => 3]]];
        $this->savePage($page, 'work', $blocks)->assertSessionHasNoErrors();
        $this->post("/admin/pages/{$page->id}/template", ['name' => 'With a project']);
        $this->post("/admin/pages/{$page->id}/publish");
        $this->delete("/admin/content/projects/{$project->id}");

        // The open builder still sends the old id.
        $this->savePage($page, 'work', $blocks)->assertSessionHasNoErrors();
        $this->assertSame([], $page->refresh()->blocks[0]['data']['project_ids']);
        $this->post("/admin/pages/{$page->id}/revert")->assertSessionHasNoErrors();
        $this->post('/admin/pages', ['title' => 'Copy', 'slug' => 'copy', 'template_id' => Models\PageTemplate::latest('id')->value('id')])
            ->assertSessionHasNoErrors();
    }

    public function test_uploads_are_limited_by_the_library_and_not_by_php_defaults(): void
    {
        $this->assertStringContainsString($this->app->basePath('php'), (string) getenv('PHP_INI_SCAN_DIR'));
        $this->assertSame('10M', parse_ini_file($this->app->basePath('php/uploads.ini'))['upload_max_filesize']);
    }

    public function test_a_sideways_photograph_is_turned_upright(): void
    {
        $canvas = imagecreatetruecolor(40, 20);
        ob_start();
        imagejpeg($canvas);
        $jpeg = ob_get_clean();
        // A minimal EXIF block holding one tag: Orientation = 6, "rotate a quarter turn clockwise".
        $tiff = "II\x2a\x00".pack('V', 8).pack('v', 1).pack('vvVvv', 0x0112, 3, 1, 6, 0).pack('V', 0);
        $exif = "Exif\0\0".$tiff;
        $jpeg = substr($jpeg, 0, 2)."\xff\xe1".pack('n', strlen($exif) + 2).$exif.substr($jpeg, 2);

        $media = $this->admin()->post('/admin/media', ['file' => UploadedFile::fake()->createWithContent('phone.jpg', $jpeg)], ['Accept' => 'application/json'])
            ->assertCreated()->json();

        $this->assertSame([20, 40], [$media['width'], $media['height']]);
        $stored = Storage::get("media/{$media['id']}/w20.webp");
        $this->assertStringNotContainsString('Exif', $stored);
    }

    public function test_the_card_preview_shows_the_list_with_the_draft_in_it(): void
    {
        $project = $this->admin()->project();

        $this->get("/admin/preview/projects/{$project->id}?view=list")
            ->assertInertia(fn (Assert $p) => $p->component('Public/Projects')->where('projects', fn ($all) => collect($all)->contains('title', 'A project')));
        auth()->logout();
        $this->get('/projects')->assertInertia(fn (Assert $p) => $p->where('projects', fn ($all) => ! collect($all)->contains('title', 'A project')));
    }

    public function test_hidden_sections_are_not_linked_from_anywhere(): void
    {
        $settings = Models\Setting::current();
        $sections = $settings->sections;
        $sections['projects']['visible'] = false;
        $sections['about']['visible'] = false;
        $settings->update(['sections' => $sections]);

        $this->get('/')->assertInertia(fn (Assert $p) => $p
            ->where('site.nav', fn ($nav) => collect($nav)->pluck('key')->intersect(['about', 'projects'])->isEmpty())
            ->where('home.work.url', null)->where('home.work.items', [])
            ->where('home.about.url', null)
            ->where('home.hero.pillars', fn ($pillars) => collect($pillars)->pluck('feature.url')->filter()->every(fn ($url) => ! str_contains($url, '/projects'))));
        $this->get('/about')->assertNotFound();
        $this->get('/sitemap.xml')->assertDontSee('/projects');
    }

    public function test_the_public_form_and_error_page_speak_french(): void
    {
        $this->post('/fr/contact', [])->assertSessionHasErrors(['name' => 'Le champ « nom » est obligatoire.']);
        $this->get('/fr/nulle-part')->assertNotFound()->assertInertia(fn (Assert $p) => $p->component('Error')->where('locale', 'fr'));
        $this->get('/nowhere')->assertNotFound()->assertInertia(fn (Assert $p) => $p->where('locale', 'en'));
    }
}
