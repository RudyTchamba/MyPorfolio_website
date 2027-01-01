<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Media;
use App\Services\MediaLibrary;
use Illuminate\Http\Request;
use Inertia\Inertia;

class LibraryController extends Controller
{
    public function __construct(private MediaLibrary $library) {}

    public function index()
    {
        return Inertia::render('Admin/Media', ['media' => $this->list()]);
    }

    /** For the media picker inside forms. */
    public function json()
    {
        return response()->json($this->list());
    }

    public function store(Request $request)
    {
        $request->validate(['file' => ['required', 'file']], ['file.uploaded' => 'The server refused the file. The limit is 10 MB.']);
        $media = $this->library->store($request->file('file'));
        ActivityLog::record('uploaded', 'Media', $media->original_name);

        return response()->json($this->present($media), 201);
    }

    public function update(Request $request, Media $media)
    {
        $data = $request->validate([
            'alt.en' => ['nullable', 'string', 'max:200'], 'alt.fr' => ['nullable', 'string', 'max:200'],
            'caption.en' => ['nullable', 'string', 'max:200'], 'caption.fr' => ['nullable', 'string', 'max:200'],
            'focus' => ['nullable', 'string', 'regex:/^(100|\d{1,2})% (100|\d{1,2})%$/'],
            'cutout' => ['boolean'],
        ]);
        $media->update([
            'alt' => array_filter($data['alt'] ?? []),
            'caption' => array_filter($data['caption'] ?? []),
            'focus' => $data['focus'] ?? null,
            'cutout' => $data['cutout'] ?? $media->cutout,
        ]);

        return back()->with('status', 'Description saved.');
    }

    public function replace(Request $request, Media $media)
    {
        $request->validate(['file' => ['required', 'file']], ['file.uploaded' => 'The server refused the file. The limit is 10 MB.']);
        $this->library->replace($media, $request->file('file'));
        ActivityLog::record('replaced', 'Media', $media->original_name);

        return response()->json($this->present($media->refresh()));
    }

    public function usage(Media $media)
    {
        return response()->json($this->library->usage($media));
    }

    public function destroy(Media $media)
    {
        $this->library->delete($media);
        ActivityLog::record('deleted', 'Media', $media->original_name);

        return back()->with('status', 'File deleted.');
    }

    private function list()
    {
        return Media::latest()->get()->map(fn (Media $m) => $this->present($m));
    }

    private function present(Media $m): array
    {
        return [
            'id' => $m->id, 'name' => $m->original_name, 'kind' => $m->isImage() ? 'image' : 'document',
            'url' => $m->url(), 'thumb' => $m->isImage() ? $m->url(min($m->widths)) : null,
            'width' => $m->width, 'height' => $m->height, 'size' => $m->size, 'public' => (bool) $m->is_public,
            'alt' => (object) ($m->alt ?? []), 'caption' => (object) ($m->caption ?? []), 'focus' => $m->focus, 'cutout' => $m->cutout,
            'mime' => $m->mime, 'version' => $m->updated_at?->timestamp,
        ];
    }
}
