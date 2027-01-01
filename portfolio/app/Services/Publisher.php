<?php

namespace App\Services;

use App\Models\ActivityLog;
use App\Models\Certification;
use App\Models\Content;
use App\Models\Page;
use App\Models\SlugRedirect;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** The only way content becomes, or stops being, public. */
final class Publisher
{
    public function __construct(private MediaLibrary $media) {}

    public function publish(Content|Page $item): void
    {
        if ($item instanceof Certification && ! $item->completion_confirmed) {
            throw ValidationException::withMessages([
                'completion_confirmed' => 'Confirm that you completed and obtained this before publishing it.',
            ]);
        }
        $values = $item->values();
        if ($item instanceof Content) {
            $missing = array_filter($item::definition()['publish_requires'] ?? [], fn ($name) => empty($values[$name]));
            if ($missing) {
                throw ValidationException::withMessages(collect($missing)->mapWithKeys(
                    fn (string $name) => [$name => 'Fill in “'.str_replace('_', ' ', $name).'” before publishing.'],
                )->all());
            }
        }
        DB::transaction(function () use ($item, $values) {
            $this->keepOldAddress($item, $values);
            $item->update(['status' => 'published', 'published' => $values, 'published_at' => now()]);
            $this->done('published', $item);
        });
    }

    public function unpublish(Content|Page $item): void
    {
        DB::transaction(function () use ($item) {
            $item->update(['status' => 'draft', 'published' => null, 'published_at' => null]);
            $this->done('unpublished', $item);
        });
    }

    public function archive(Content|Page $item): void
    {
        DB::transaction(function () use ($item) {
            $item->update(['status' => 'archived', 'published' => null, 'published_at' => null]);
            $this->done('archived', $item);
        });
    }

    /** Throws away draft edits and returns to what is live. */
    public function revert(Content|Page $item): void
    {
        if ($item->published === null) {
            return;
        }
        DB::transaction(function () use ($item) {
            $snapshot = $item->restorable();
            $item instanceof Page ? $item->update($snapshot) : $item->write($snapshot);
        });
        $this->done('reverted', $item);
    }

    /** When a published address changes, the old one redirects to the new one. */
    private function keepOldAddress(Content|Page $item, array $values): void
    {
        $resource = $item instanceof Page ? 'pages' : $item::RESOURCE;
        $new = $values['slug'] ?? null;
        if ($new === null) {
            return;
        }
        // An address in use again stops redirecting.
        SlugRedirect::where(['resource' => $resource, 'old_slug' => $new])->delete();
        $old = $item->published['slug'] ?? null;
        if ($old !== null && $old !== $new) {
            SlugRedirect::updateOrCreate(['resource' => $resource, 'old_slug' => $old], ['record_id' => $item->getKey()]);
        }
    }

    private function done(string $action, Model $item): void
    {
        $label = $item instanceof Page ? ($item->title['en'] ?? $item->slug) : $item->displayName();
        ActivityLog::record($action, class_basename($item), $label);
        $this->media->syncVisibility();
    }
}
