import { Link, router, usePage } from '@inertiajs/react';
import { ChevronDown, ChevronUp, Copy, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { FieldForm } from '../../components/admin/FieldForm';
import { SortableList } from '../../components/admin/Sortable';
import { emptyRecord, type Field, type Options, type Values } from '../../components/admin/types';
import { useUnsaved } from '../../components/admin/useUnsaved';
import AdminLayout from '../../layouts/AdminLayout';
import type { SharedProps } from '../../types';
import { Status } from './ResourceIndex';

type BlockData = { id: string; type: string; data: Values };
type PageData = { id: number; system: string | null; status: string; changed: boolean; url: string | null; slug: string; title: Values; summary: Values | null; seo_title: Values; seo_description: Values; blocks: BlockData[] };
type Props = { page: PageData; definitions: Record<string, { label: string; fields: Field[] }>; options: Options };

const META: Field[] = [
    { name: 'title', label: 'Title', type: 'text', localized: true, required: true },
    { name: 'summary', label: 'Summary shown under the title', type: 'textarea', localized: true },
    { name: 'seo_title', label: 'Title for search engines (optional)', type: 'text', localized: true },
    { name: 'seo_description', label: 'Description for search engines (optional)', type: 'textarea', localized: true },
];

export default function Builder(props: Props) {
    return <Editor key={props.page.id} {...props} />;
}

function Editor({ page, definitions, options }: Props) {
    const { errors } = usePage<SharedProps>().props;
    const initial = { title: page.title ?? {}, summary: page.summary ?? {}, seo_title: page.seo_title ?? {}, seo_description: page.seo_description ?? {}, slug: page.slug, blocks: page.blocks };
    const [draft, setDraft] = useState(initial);
    const [saved, setSaved] = useState(initial);
    const [open, setOpen] = useState<string | null>(null);
    const [adding, setAdding] = useState('');
    const [previewing, setPreviewing] = useState(false);
    const [lang, setLang] = useState<'en' | 'fr'>('en');
    const [version, setVersion] = useState(0);
    const [busy, setBusy] = useState(false);
    const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
    const allowLeave = useUnsaved(dirty);
    const base = `/admin/pages/${page.id}`;
    const setBlocks = (blocks: BlockData[]) => setDraft((d) => ({ ...d, blocks }));

    const reloadPreview = () => setVersion((v) => v + 1);

    const save = (then?: () => void) => {
        allowLeave();
        setBusy(true);
        router.put(base, draft as any, {
            preserveScroll: true,
            preserveState: true,
            // With a follow-up request the preview reloads after it, not alongside: both write the session.
            onSuccess: () => { setSaved(draft); if (then) then(); else reloadPreview(); },
            onFinish: () => setBusy(false),
        });
    };
    const act = (action: string) => router.post(`${base}/${action}`, {}, { preserveScroll: true, preserveState: action !== 'revert', onFinish: reloadPreview });

    const add = () => {
        if (!adding) return;
        const block = { id: crypto.randomUUID(), type: adding, data: emptyRecord(definitions[adding].fields) };
        setBlocks([...draft.blocks, block]);
        setOpen(block.id);
        setAdding('');
    };

    const summaryOf = (block: BlockData) => {
        const v = block.data.title ?? block.data.heading ?? block.data.text ?? block.data.label;
        return (typeof v === 'object' ? v?.en : v) || '';
    };

    return (
        <AdminLayout
            title={draft.title.en || 'Page'}
            actions={
                <>
                    <Link className="btn quiet" href="/admin/pages">All pages</Link>
                    <button type="button" className="btn" disabled={busy} onClick={() => save()}>Save draft</button>
                    <button type="button" className="btn primary" disabled={busy} onClick={() => save(() => act('publish'))}>Publish</button>
                </>
            }
        >
            {/* The preview needs the right-hand column, so the panel stays on top while it is open. */}
            <div className={previewing ? undefined : 'with-panel'}>
                <aside className={previewing ? 'state-bar' : 'side-panel'} aria-label="Publication">
                    <div className="panel-status">
                        <Status status={page.status} changed={page.changed} />
                        {dirty ? <span className="badge changed">not saved</span> : null}
                    </div>
                    <button type="button" className="btn quiet" aria-pressed={previewing} onClick={() => (previewing ? setPreviewing(false) : save(() => setPreviewing(true)))}>
                        {previewing ? 'Close preview' : 'Save and preview'}
                    </button>
                    {page.url ? <a className="btn quiet" href={page.url} target="_blank" rel="noreferrer">View published</a> : null}
                    {page.changed ? <button type="button" className="btn quiet" onClick={() => confirm('Discard your unpublished edits?') && act('revert')}>Discard edits</button> : null}
                    {page.status === 'published' && page.system !== 'home' ? <button type="button" className="btn quiet" onClick={() => act('unpublish')}>Unpublish</button> : null}
                </aside>

                <div className={previewing ? 'builder with-preview' : 'builder'}>
                    <div>
                        <div className="editor">
                            <FieldForm fields={META} values={draft} onChange={(v) => setDraft(v as typeof draft)} errors={errors} options={options} />
                            {page.system ? null : (
                                <div className="form-row">
                                    <label htmlFor="slug">Address slug</label>
                                    <input id="slug" value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} />
                                    {errors.slug ? <p className="error">{errors.slug}</p> : null}
                                </div>
                            )}
                        </div>

                        <h2>Blocks</h2>
                        <SortableList items={draft.blocks} id={(b) => b.id} label={(b) => definitions[b.type].label} onReorder={setBlocks}>
                            {(block, index) => {
                                const def = definitions[block.type];
                                const expanded = open === block.id;
                                const prefix = `blocks.${index}.data.`;
                                const broken = Object.keys(errors).some((k) => k.startsWith(prefix));
                                return (
                                    <div className="block-item">
                                        <div className="block-row">
                                            <button type="button" className="block-toggle" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : block.id)}>
                                                {expanded ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
                                                <strong>{def.label}</strong> <span className="muted">{summaryOf(block)}</span>
                                                {broken ? <span className="badge changed">needs attention</span> : null}
                                            </button>
                                            <button type="button" className="btn quiet" aria-label={`Duplicate ${def.label}`} onClick={() => setBlocks(draft.blocks.toSpliced(index + 1, 0, { ...structuredClone(block), id: crypto.randomUUID() }))}><Copy size={14} aria-hidden="true" /></button>
                                            <button type="button" className="btn quiet" aria-label={`Delete ${def.label}`} onClick={() => confirm(`Remove this ${def.label.toLowerCase()} block?`) && setBlocks(draft.blocks.filter((b) => b.id !== block.id))}><Trash2 size={14} aria-hidden="true" /></button>
                                        </div>
                                        {expanded ? (
                                            <div className="block-body">
                                                <FieldForm fields={def.fields} values={block.data} errors={errors} options={options} prefix={prefix} onChange={(data) => setBlocks(draft.blocks.map((b) => (b.id === block.id ? { ...b, data } : b)))} />
                                            </div>
                                        ) : null}
                                    </div>
                                );
                            }}
                        </SortableList>

                        <div className="add-block">
                            <label htmlFor="add-block">Add a block</label>
                            <select id="add-block" value={adding} onChange={(e) => setAdding(e.target.value)}>
                                <option value="">Choose a type…</option>
                                {Object.entries(definitions).map(([key, def]) => <option key={key} value={key}>{def.label}</option>)}
                            </select>
                            <button type="button" className="btn" onClick={add} disabled={!adding}>Add</button>
                        </div>

                        <div className="danger">
                            <button type="button" className="btn quiet" onClick={() => { const name = prompt('Name for this template'); if (name) save(() => router.post(`${base}/template`, { name }, { preserveState: true, preserveScroll: true, onFinish: reloadPreview })); }}>Save as a template</button>
                            {page.system ? null : <button type="button" className="btn destructive" onClick={() => { if (confirm('Delete this page?')) { allowLeave(); router.delete(base); } }}>Delete page</button>}
                        </div>
                    </div>

                    {previewing ? (
                        <div className="preview-pane">
                            <div className="chips" role="group" aria-label="Preview language">
                                {(['en', 'fr'] as const).map((l) => <button key={l} type="button" className="btn" aria-pressed={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</button>)}
                                <a className="btn quiet" href={`/admin/preview/pages/${page.id}?lang=${lang}`} target="_blank" rel="noreferrer">Open in a tab</a>
                            </div>
                            {/* Same origin, so the preview is the real public page. */}
                            <iframe key={`${lang}-${version}`} title="Page preview" src={`/admin/preview/pages/${page.id}?lang=${lang}`} />
                        </div>
                    ) : null}
                </div>
            </div>
        </AdminLayout>
    );
}
