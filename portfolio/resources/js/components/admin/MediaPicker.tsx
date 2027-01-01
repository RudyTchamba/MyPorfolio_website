import { FileText, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { request } from './http';
import type { MediaItem } from './types';

let cache: MediaItem[] | null = null;

export async function uploadFile(file: File): Promise<MediaItem> {
    const body = new FormData();
    body.append('file', file);
    const item = await request<MediaItem>('/admin/media', { method: 'POST', body });
    cache = cache ? [item, ...cache] : null;
    return item;
}

export function useMedia() {
    const [items, setItems] = useState<MediaItem[]>(cache ?? []);
    const reload = () => request<MediaItem[]>('/admin/media.json').then((list) => setItems((cache = list)));
    useEffect(() => {
        void reload();
    }, []);
    return { items, reload };
}

/** A chosen file, with buttons to pick from the library or upload a replacement. */
export function MediaField({ value, kind, onChange, label }: { value: string | null; kind: 'image' | 'document'; onChange: (id: string | null) => void; label: string }) {
    const { items, reload } = useMedia();
    const dialog = useRef<HTMLDialogElement>(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const chosen = items.find((m) => m.id === value);

    const upload = async (file: File | undefined) => {
        if (!file) return;
        setBusy(true);
        setError('');
        try {
            const item = await uploadFile(file);
            if (item.kind !== kind) throw new Error(kind === 'image' ? 'Choose an image for this field.' : 'Choose a PDF for this field.');
            await reload();
            onChange(item.id);
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="media-field">
            {chosen ? (
                <span className="media-chosen">
                    {chosen.thumb ? <img src={chosen.thumb} alt="" /> : <FileText aria-hidden="true" />}
                    <a href={chosen.url} target="_blank" rel="noreferrer">{chosen.name}</a>
                </span>
            ) : (
                <span className="muted">{value ? 'Loading…' : 'Nothing selected'}</span>
            )}
            <button type="button" className="btn" onClick={() => dialog.current?.showModal()} aria-label={`Choose ${label.toLowerCase()}`}>Choose</button>
            <label className="btn">
                <Upload size={14} aria-hidden="true" /> {busy ? 'Uploading…' : value ? 'Replace' : 'Upload'}
                <input type="file" className="sr-only" aria-label={`Upload ${label.toLowerCase()}`} accept={kind === 'image' ? 'image/jpeg,image/png,image/webp' : 'application/pdf'} onChange={(e) => void upload(e.target.files?.[0])} />
            </label>
            {value ? <button type="button" className="btn quiet" onClick={() => onChange(null)}>Remove</button> : null}
            {error ? <p className="error" role="alert">{error}</p> : null}

            <dialog ref={dialog} className="picker" aria-label="Media library">
                <div className="picker-head">
                    <h2>{kind === 'image' ? 'Images' : 'Documents'}</h2>
                    <button type="button" className="btn quiet" onClick={() => dialog.current?.close()} aria-label="Close"><X size={16} aria-hidden="true" /></button>
                </div>
                <ul className="picker-grid">
                    {items.filter((m) => m.kind === kind).map((m) => (
                        <li key={m.id}>
                            <button type="button" aria-pressed={m.id === value} onClick={() => { onChange(m.id); dialog.current?.close(); }}>
                                {m.thumb ? <img src={m.thumb} alt="" /> : <FileText aria-hidden="true" />}
                                <span>{m.name}</span>
                            </button>
                        </li>
                    ))}
                </ul>
                {items.filter((m) => m.kind === kind).length === 0 ? <p className="muted">No file yet. Upload one with the button next to this field.</p> : null}
            </dialog>
        </div>
    );
}
