import { router } from '@inertiajs/react';
import { FileText, Upload } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { request } from '../../components/admin/http';
import { uploadFile } from '../../components/admin/MediaPicker';
import type { MediaItem } from '../../components/admin/types';
import AdminLayout from '../../layouts/AdminLayout';

export default function Media({ media }: { media: MediaItem[] }) {
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [query, setQuery] = useState('');
    const needle = query.trim().toLowerCase();
    const shown = media.filter((m) => `${m.name} ${m.alt.en ?? ''} ${m.caption.en ?? ''}`.toLowerCase().includes(needle));

    const upload = async (files: FileList | null) => {
        setBusy(true);
        setError('');
        for (const file of Array.from(files ?? [])) {
            try {
                await uploadFile(file);
            } catch (e) {
                setError(`${file.name}: ${(e as Error).message}`);
            }
        }
        setBusy(false);
        router.reload();
    };

    return (
        <AdminLayout
            title="Media"
            actions={
                <label className="adm-btn adm-btn-main">
                    <Upload size={14} aria-hidden="true" /> {busy ? 'Uploading…' : 'Upload files'}
                    <input type="file" className="sr-only" aria-label="Upload files" multiple accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => void upload(e.target.files)} />
                </label>
            }
        >
            <p className="adm-muted">JPEG, PNG, WebP or PDF, up to 10 MB. Images are re-encoded and lose their hidden data (location, camera). A file is reachable by visitors only while published content uses it.</p>
            {error ? <p className="alert" role="alert">{error}</p> : null}
            <div className="adm-toolbar">
                <label className="adm-search"><span className="adm-sr">Search files</span><input type="search" placeholder="Search files" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
            </div>
            {media.length === 0 ? <div className="adm-empty"><strong>No file yet.</strong></div> : null}
            <ul className="media-grid">
                {shown.map((m) => <Item key={`${m.id}-${m.version}`} media={m} onError={setError} />)}
            </ul>
        </AdminLayout>
    );
}

function Item({ media: m, onError }: { media: MediaItem; onError: (message: string) => void }) {
    const [alt, setAlt] = useState(m.alt);
    const [caption, setCaption] = useState(m.caption);
    const [focus, setFocus] = useState(m.focus ?? '');
    const [cutout, setCutout] = useState(m.cutout);
    const [usage, setUsage] = useState<string[] | null>(null);
    const [x, y] = (focus || '50% 30%').split(' ').map((v) => parseInt(v, 10));

    const save = (event: FormEvent) => {
        event.preventDefault();
        router.put(`/admin/media/${m.id}`, { alt, caption, focus: focus || null, cutout }, { preserveScroll: true, preserveState: true });
    };
    const replace = async (file: File | undefined) => {
        if (!file || !confirm(`Replace ${m.name}? Everything that shows it will show the new file.`)) return;
        const body = new FormData();
        body.append('file', file);
        try {
            await request(`/admin/media/${m.id}/replace`, { method: 'POST', body });
            router.reload();
        } catch (e) {
            onError(`${file.name}: ${(e as Error).message}`);
        }
    };

    return (
        <li>
            {m.thumb ? (
                <button
                    type="button" className="media-thumb media-focus" aria-label={`Set the point of ${m.name} to keep when it is cropped`}
                    onClick={(e) => {
                        if (!e.detail) return; // A click from the keyboard has no position; the field below does the same.
                        const box = e.currentTarget.querySelector('img')!.getBoundingClientRect();
                        const at = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 100);
                        setFocus(`${at((e.clientX - box.left) / box.width)}% ${at((e.clientY - box.top) / box.height)}%`);
                    }}
                >
                    <span style={{ position: 'relative' }}><img src={`${m.thumb}?v=${m.version}`} alt="" /><i style={{ left: `${x}%`, top: `${y}%` }} /></span>
                </button>
            ) : <span className="media-thumb"><FileText size={40} aria-hidden="true" /></span>}
            <p className="record-name">{m.name}</p>
            <p className="adm-muted">
                {m.width ? `${m.width} × ${m.height} · ` : ''}{Math.round(m.size / 1024)} KB · {m.mime.split('/')[1].toUpperCase()} · <span className={`badge ${m.public ? 'published' : 'draft'}`}>{m.public ? 'public' : 'private'}</span>
            </p>
            <details>
                <summary>Description and framing</summary>
                <form onSubmit={save}>
                    <label>Description (English)<input value={alt.en ?? ''} onChange={(e) => setAlt({ ...alt, en: e.target.value })} /></label>
                    <label>Description (French)<input value={alt.fr ?? ''} onChange={(e) => setAlt({ ...alt, fr: e.target.value })} /></label>
                    {m.kind === 'image' ? (
                        <>
                            <label>Caption (English)<input value={caption.en ?? ''} onChange={(e) => setCaption({ ...caption, en: e.target.value })} /></label>
                            <label>Caption (French)<input value={caption.fr ?? ''} onChange={(e) => setCaption({ ...caption, fr: e.target.value })} /></label>
                            <label>Point to keep when cropped<input value={focus} placeholder="50% 30%" pattern="(100|\d{1,2})% (100|\d{1,2})%" onChange={(e) => setFocus(e.target.value)} /></label>
                            <label className="check"><input type="checkbox" checked={cutout} onChange={(e) => setCutout(e.target.checked)} /> Background removed (cut-out)</label>
                        </>
                    ) : null}
                    <button type="submit" className="btn">Save</button>
                </form>
            </details>
            <div className="actions">
                <a className="btn quiet" href={m.url} target="_blank" rel="noreferrer">Open</a>
                <label className="btn quiet">Replace
                    <input type="file" className="sr-only" aria-label={`Replace ${m.name}`} accept={m.kind === 'image' ? 'image/jpeg,image/png,image/webp' : 'application/pdf'} onChange={(e) => void replace(e.target.files?.[0])} />
                </label>
                <button type="button" className="btn quiet" onClick={() => request<string[]>(`/admin/media/${m.id}/usage`).then(setUsage).catch((e) => onError(e.message))}>Where used</button>
                <button type="button" className="btn destructive" onClick={() => confirm(`Delete ${m.name}?`) && router.delete(`/admin/media/${m.id}`, { preserveScroll: true })}>Delete</button>
            </div>
            {usage ? <p className="adm-muted" role="status">{usage.length ? `Used by: ${usage.join(', ')}` : 'Not used anywhere.'}</p> : null}
        </li>
    );
}
