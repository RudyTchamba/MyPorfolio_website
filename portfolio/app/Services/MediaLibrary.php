<?php

namespace App\Services;

use App\Models;
use App\Models\Media;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

/**
 * Uploads are identified by their content, never by the name or type the browser claims. Images are
 * re-encoded (which drops EXIF data, including location); the original file is not kept.
 */
final class MediaLibrary
{
    private const WIDTHS = [480, 960, 1600];

    private const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

    private const MAX_BYTES = 10 * 1024 * 1024;

    private const MAX_PIXELS = 40_000_000;

    /** Every table that can refer to a media id, in a working or a published copy. */
    private const REFERRERS = [
        Models\Project::class, Models\Certification::class, Models\Achievement::class, Models\ResearchItem::class,
        Models\Experience::class, Models\StoryChapter::class, Models\Document::class, Models\Pillar::class,
        Models\Skill::class, Models\Page::class, Models\PageTemplate::class, Models\Profile::class, Models\Setting::class,
    ];

    /** Records whose published snapshot can make a file public. */
    /** Each model whose published copy may show a file, with the built-in page it belongs to. */
    private const PUBLISHED = [
        Models\Project::class => 'projects', Models\Certification::class => 'certifications',
        Models\Achievement::class => 'achievements', Models\ResearchItem::class => 'research',
        Models\Experience::class => 'experience', Models\StoryChapter::class => 'about', Models\Page::class => null,
    ];

    public function store(UploadedFile|string $file, ?string $name = null, array $alt = []): Media
    {
        $path = $file instanceof UploadedFile ? $file->getRealPath() : $file;
        $name ??= $file instanceof UploadedFile ? $file->getClientOriginalName() : basename($file);

        if (filesize($path) > self::MAX_BYTES) {
            $this->reject('The file is larger than 10 MB.');
        }
        $mime = (new \finfo(FILEINFO_MIME_TYPE))->file($path);

        if (in_array($mime, self::IMAGE_TYPES, true)) {
            return $this->storeImage($path, $name, $alt);
        }
        if ($mime === 'application/pdf' && file_get_contents($path, length: 5) === '%PDF-') {
            $media = Media::create(['original_name' => $this->safeName($name), 'mime' => $mime, 'size' => filesize($path), 'alt' => $alt]);
            Storage::put($media->directory().'/file.pdf', file_get_contents($path));

            return $media;
        }
        $this->reject('Only JPEG, PNG, WebP and PDF files are accepted.');
    }

    private function storeImage(string $path, string $name, array $alt): Media
    {
        $size = @getimagesize($path);
        if (! $size || $size[0] * $size[1] > self::MAX_PIXELS) {
            $this->reject('The image could not be read or is larger than 40 megapixels.');
        }
        $source = @imagecreatefromstring(file_get_contents($path));
        if (! $source) {
            $this->reject('The image could not be read.');
        }
        imagepalettetotruecolor($source);
        $source = $this->upright($source, $path);
        [$width, $height] = [imagesx($source), imagesy($source)];
        $widths = array_values(array_unique(array_map(fn ($w) => min($w, $width), self::WIDTHS)));

        $media = Media::create([
            'original_name' => $this->safeName($name), 'mime' => 'image/webp', 'size' => 0,
            'width' => $width, 'height' => $height, 'widths' => $widths, 'alt' => $alt,
        ]);
        Storage::makeDirectory($media->directory());
        $total = 0;
        foreach ($widths as $target) {
            $scaled = $target === $width ? $source : imagescale($source, $target);
            imagealphablending($scaled, false);
            imagesavealpha($scaled, true);
            ob_start();
            imagewebp($scaled, null, 82);
            $bytes = ob_get_clean();
            Storage::put($media->directory()."/w$target.webp", $bytes);
            $total += strlen($bytes);
        }
        $media->update(['size' => $total]);

        return $media;
    }

    /** Cameras often store a photograph sideways and record the rotation in EXIF, which is not kept. */
    private function upright(\GdImage $image, string $path): \GdImage
    {
        $exif = function_exists('exif_read_data') ? @exif_read_data($path) : false;
        // Orientation => [mirrored, degrees counter-clockwise]
        [$mirrored, $angle] = [
            2 => [true, 0], 3 => [false, 180], 4 => [true, 180], 5 => [true, 90],
            6 => [false, -90], 7 => [true, -90], 8 => [false, 90],
        ][$exif['Orientation'] ?? 1] ?? [false, 0];

        if ($mirrored) {
            imageflip($image, IMG_FLIP_HORIZONTAL);
        }

        return $angle === 0 ? $image : imagerotate($image, $angle, 0);
    }

    public function isUsed(Media $media): bool
    {
        return $this->usage($media) !== [];
    }

    /** Where a file is referred to, in a working or a published copy. @return list<string> */
    public function usage(Media $media): array
    {
        $used = [];
        foreach (self::REFERRERS as $model) {
            foreach ($model::query()->cursor() as $row) {
                if (str_contains(json_encode($row->getAttributes()), $media->id)) {
                    $label = $row instanceof Models\Content ? $row->displayName() : ($row->name ?? $row->site_name ?? $row->slug ?? '');
                    $used[] = trim(class_basename($model).' '.(is_string($label) ? $label : ''));
                }
            }
        }

        return $used;
    }

    public function delete(Media $media): void
    {
        if ($this->isUsed($media)) {
            $this->reject('This file is used by some content. Remove it there first.');
        }
        Storage::deleteDirectory($media->directory());
        $media->delete();
    }

    /** New content under the same identifier, so everything that uses the file shows the new one. */
    public function replace(Media $media, UploadedFile $file): Media
    {
        $fresh = $this->store($file);
        if ($fresh->isImage() !== $media->isImage()) {
            Storage::deleteDirectory($fresh->directory());
            $fresh->delete();
            $this->reject('Replace an image with an image, and a PDF with a PDF.');
        }
        // The new files go in first, so a failure part way never leaves the entry without a file.
        $names = [];
        foreach (Storage::files($fresh->directory()) as $path) {
            $names[] = $name = basename($path);
            Storage::move($path, $media->directory().'/'.$name);
        }
        Storage::delete(array_filter(Storage::files($media->directory()), fn ($path) => ! in_array(basename($path), $names, true)));
        Storage::deleteDirectory($fresh->directory());
        $media->update($fresh->only(['original_name', 'mime', 'size', 'width', 'height', 'widths']));
        $fresh->delete();

        return $media;
    }

    /**
     * A file is public only while something published refers to it, so attachments of drafts cannot
     * be fetched by guessing or remembering their address.
     */
    public function syncVisibility(): void
    {
        $public = [];
        $settings = Models\Setting::current();
        foreach (self::PUBLISHED as $model => $section) {
            // A hidden page takes its files with it; one also used elsewhere stays public through that use.
            if ($section && ! ($settings->sections[$section]['visible'] ?? true)) {
                continue;
            }
            foreach ($model::query()->where('status', 'published')->pluck('published') as $snapshot) {
                $public[] = json_encode($snapshot);
            }
        }
        // A CV or any other download becomes public through a published, visible document only.
        foreach (Models\Document::query()->where('status', 'published')->pluck('published') as $snapshot) {
            if (! empty($snapshot['visible'])) {
                $public[] = json_encode($snapshot);
            }
        }
        $public[] = json_encode(collect(Models\Profile::current()->getAttributes())->except(['cv_en_id', 'cv_fr_id']));
        $shared = $settings->getAttributes();
        if (! ($settings->sections['about']['visible'] ?? true)) {
            unset($shared['about_gallery']);
        }
        $public[] = json_encode($shared);
        $public[] = json_encode(Models\Pillar::query()->where('visible', true)->pluck('photo_id'));
        $public[] = json_encode(Models\Skill::query()->where('visible', true)->pluck('logo_id'));
        $haystack = implode(' ', $public);

        DB::transaction(function () use ($haystack) {
            foreach (Media::query()->get() as $media) {
                $visible = str_contains($haystack, $media->id);
                if ($media->is_public !== $visible) {
                    $media->update(['is_public' => $visible]);
                }
            }
        });
    }

    private function safeName(string $name): string
    {
        return mb_substr(preg_replace('/[^\pL\pN._ -]+/u', '-', basename($name)), 0, 120) ?: 'file';
    }

    private function reject(string $message): never
    {
        throw ValidationException::withMessages(['file' => $message]);
    }
}
