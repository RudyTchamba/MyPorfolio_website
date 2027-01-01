import { Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { FieldForm } from '../../components/admin/FieldForm';
import type { Options, Values } from '../../components/admin/types';
import { useUnsaved } from '../../components/admin/useUnsaved';
import AdminLayout from '../../layouts/AdminLayout';
import type { SharedProps } from '../../types';
import { Status, type Resource } from './ResourceIndex';

type Item = { id: number; label: string; status: string | null; changed: boolean; url: string | null };
type Props = { resource: Resource; item: Item | null; values: Values; options: Options };

export default function ResourceEdit(props: Props) {
    // Remount when another record is opened, so the form never keeps the previous one's values.
    return <Editor key={`${props.resource.key}-${props.item?.id ?? 'new'}`} {...props} />;
}

function Editor({ resource, item, values: initial, options }: Props) {
    const [values, setValues] = useState<Values>(initial);
    const [saved, setSaved] = useState<Values>(initial);
    const [busy, setBusy] = useState(false);
    const { errors } = usePage<SharedProps>().props;
    const base = `/admin/content/${resource.key}`;
    // Compared with what was last sent: the server tidies values, so its copy never matches byte for byte.
    const dirty = JSON.stringify(values) !== JSON.stringify(saved);
    const allowLeave = useUnsaved(dirty);

    const save = (then?: () => void) => {
        allowLeave();
        setBusy(true);
        const options = { preserveScroll: true, preserveState: true, onSuccess: () => { setSaved(values); then?.(); }, onFinish: () => setBusy(false) };
        if (item) router.put(`${base}/${item.id}`, { values }, options);
        else router.post(base, { values }, options);
    };
    const act = (action: string) => router.post(`${base}/${item!.id}/${action}`, {}, { preserveScroll: true, preserveState: action !== 'revert' ? true : false });
    const preview = (query: string) => window.open(`/admin/preview/${resource.key}/${item!.id}${query}`, '_blank');

    return (
        <AdminLayout
            title={item ? item.label : `New ${resource.singular}`}
            actions={
                <>
                    <Link className="adm-btn" href={base}>All {resource.title.toLowerCase()}</Link>
                    <button type="button" className="btn" disabled={busy} onClick={() => save()}>{resource.publishable ? 'Save draft' : 'Save'}</button>
                    {resource.publishable && item ? (
                        <button type="button" className="btn primary" disabled={busy} onClick={() => save(() => act('publish'))}>Publish</button>
                    ) : null}
                </>
            }
        >
            <div className={item && resource.publishable ? 'with-panel' : undefined}>
                {item && resource.publishable ? (
                    <aside className="side-panel" aria-label="Publication">
                        <div className="panel-status">
                            <Status status={item.status} changed={item.changed} />
                            {dirty ? <span className="badge changed">not saved</span> : null}
                        </div>
                        <button type="button" className="btn quiet" onClick={() => preview('')}>Preview (English)</button>
                        <button type="button" className="btn quiet" onClick={() => preview('?lang=fr')}>Preview (French)</button>
                        {resource.key === 'certifications' || resource.key === 'projects' ? <button type="button" className="btn quiet" onClick={() => preview('?view=list')}>Preview the card</button> : null}
                        {item.url ? <a className="btn quiet" href={item.url} target="_blank" rel="noreferrer">View published</a> : null}
                        {item.status === 'published' ? <button type="button" className="btn quiet" onClick={() => act('unpublish')}>Unpublish</button> : null}
                        {item.changed ? <button type="button" className="btn quiet" onClick={() => confirm('Discard your unpublished edits?') && act('revert')}>Discard edits</button> : null}
                        {item.status !== 'archived' ? <button type="button" className="btn quiet" onClick={() => act('archive')}>Archive</button> : null}
                    </aside>
                ) : null}
                <div>
                    {resource.publishable && !item ? <p className="muted">A new entry is a private draft until you publish it.</p> : null}

                    <form
                        className="editor"
                        onSubmit={(e) => {
                            e.preventDefault();
                            save();
                        }}
                    >
                        <FieldForm fields={resource.fields} values={values} onChange={setValues} errors={errors} options={options} />
                        <button type="submit" className="btn primary" disabled={busy}>{resource.publishable ? 'Save draft' : 'Save'}</button>
                    </form>

                    {item && !resource.fixed ? (
                        <div className="danger">
                            <button type="button" className="btn destructive" onClick={() => { if (confirm(`Delete “${item.label}”? This cannot be undone.`)) { allowLeave(); router.delete(`${base}/${item.id}`); } }}>
                                Delete {resource.singular}
                            </button>
                        </div>
                    ) : null}
                </div>
            </div>
        </AdminLayout>
    );
}
