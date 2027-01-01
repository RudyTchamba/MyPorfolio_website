<?php

namespace App\Http\Controllers\Admin;

use App\Content\Copy;
use App\Content\Fields;
use App\Content\Resources;
use App\Http\Controllers\Controller;
use App\Models;
use App\Services\ContactInbox;
use App\Services\MediaLibrary;
use App\Services\Publisher;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Inertia\Inertia;

/** Overview, messages, profile, settings and history. */
class DeskController extends Controller
{
    /** The editorial state of the site, counted from the records themselves. */
    public function overview()
    {
        $pending = [];
        $collections = collect(Resources::all())->filter(fn ($d) => $d['publishable'])->map(function ($definition, $key) use (&$pending) {
            $items = $definition['model']::query()->ordered()->get();
            foreach ($items as $item) {
                $changed = $item->status === 'published' && $item->hasUnpublishedChanges();
                if ($item->status === 'draft' || $changed) {
                    $pending[] = ['resource' => $key, 'id' => $item->id, 'label' => $item->displayName(), 'kind' => $definition['singular'], 'changed' => $changed];
                }
            }

            return [
                'key' => $key,
                'title' => $definition['title'],
                'published' => $items->where('status', 'published')->count(),
                'drafts' => $items->where('status', 'draft')->count(),
                'archived' => $items->where('status', 'archived')->count(),
                'changed' => $items->filter->hasUnpublishedChanges()->count(),
            ];
        })->values();

        $profile = Models\Profile::current();
        $checks = [
            ['label' => 'No portrait is chosen', 'ok' => (bool) $profile->photo_id, 'href' => '/admin/profile'],
            ['label' => 'The positioning sentence is empty', 'ok' => ! empty($profile->positioning['en']), 'href' => '/admin/profile'],
            ['label' => 'A visible pillar has no photograph', 'ok' => Models\Pillar::where('visible', true)->whereNull('photo_id')->doesntExist(), 'href' => '/admin/content/pillars'],
            ['label' => 'No CV is offered for download', 'ok' => Models\Document::live()->get()->contains(fn ($d) => $d->published['purpose'] === 'cv' && ! empty($d->published['visible'])), 'href' => '/admin/content/documents'],
            ['label' => 'No project is published', 'ok' => Models\Project::live()->exists(), 'href' => '/admin/content/projects'],
        ];
        $unconfirmed = Models\Certification::where('completion_confirmed', false)->count();
        if ($unconfirmed) {
            $checks[] = ['label' => "$unconfirmed ".($unconfirmed === 1 ? 'certification awaits' : 'certifications await').' your confirmation', 'ok' => false, 'href' => '/admin/content/certifications'];
        }

        return Inertia::render('Admin/Overview', [
            'collections' => $collections,
            'pending' => $pending,
            'checks' => array_values(array_filter($checks, fn ($c) => ! $c['ok'])),
            'unread' => Models\ContactMessage::whereNull('read_at')->count(),
            'activity' => Models\ActivityLog::latest('id')->limit(8)->get(),
        ]);
    }

    /** Titles of every record, for the dashboard's quick search. */
    public function search()
    {
        $records = collect(Resources::all())->flatMap(fn ($definition, $key) => $definition['model']::query()->ordered()->get()
            ->map(fn ($item) => ['label' => $item->displayName(), 'hint' => $definition['singular'], 'href' => "/admin/content/$key/{$item->id}"]));
        $pages = Models\Page::whereNull('system')->get()
            ->map(fn ($page) => ['label' => $page->title['en'] ?? $page->slug, 'hint' => 'page', 'href' => "/admin/pages/{$page->id}"]);

        return response()->json($records->concat($pages)->values());
    }

    public function activity()
    {
        return Inertia::render('Admin/Activity', ['activity' => Models\ActivityLog::latest('id')->limit(200)->get()]);
    }

    public function messages()
    {
        return Inertia::render('Admin/Messages', [
            'messages' => Models\ContactMessage::latest('id')->get(),
            'retentionMonths' => config('retention.contact_message_months'),
            'formOpen' => ContactInbox::isOpen(),
        ]);
    }

    public function toggleRead(Models\ContactMessage $message)
    {
        $message->update(['read_at' => $message->read_at ? null : now()]);

        return back();
    }

    public function deleteMessage(Models\ContactMessage $message)
    {
        $message->delete();

        return back()->with('status', 'Message deleted.');
    }

    public function singleton(string $which)
    {
        [$record, $fields, $title] = $this->resolve($which);
        $values = match ($which) {
            'settings' => $record->values(),
            'copy' => $record->copyValues(),
            default => collect($fields)->mapWithKeys(fn ($f) => [$f['name'] => $record->getAttribute($f['name'])])->all(),
        };

        return Inertia::render('Admin/Singleton', ['which' => $which, 'title' => $title, 'fields' => $fields, 'values' => $values]);
    }

    public function saveSingleton(Request $request, string $which, Publisher $publisher)
    {
        [$record, $fields, $title] = $this->resolve($which);
        $input = (array) $request->input('values', []);
        Validator::make($input, Fields::rules($fields), [], Fields::attributes($fields))->validate();
        $values = Fields::clean($fields, $input);
        match ($which) {
            'settings' => $record->write($values),
            'copy' => $record->writeCopy($values),
            default => $record->update($values),
        };
        Models\ActivityLog::record('updated', $title, $title);
        app(MediaLibrary::class)->syncVisibility();

        return back()->with('status', 'Saved. Changes are live.');
    }

    private function resolve(string $which): array
    {
        return match ($which) {
            'profile' => [Models\Profile::current(), Resources::profile(), 'Profile'],
            'copy' => [Models\Setting::current(), Copy::fields(), 'Page texts'],
            default => [Models\Setting::current(), Resources::settings(), 'Site settings'],
        };
    }
}
