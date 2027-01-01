import { Link, router } from '@inertiajs/react';
import { Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { SortableList } from '../../components/admin/Sortable';
import type { Field, Options } from '../../components/admin/types';
import AdminLayout from '../../layouts/AdminLayout';

export type Resource = { key: string; title: string; singular: string; publishable: boolean; orderable: boolean; note?: string; fixed: boolean; columns: string[]; fields: Field[] };
type Item = { id: number; label: string; status: string | null; changed: boolean; untranslated: boolean; columns: Record<string, unknown> };
type Filter = 'all' | 'published' | 'draft' | 'changed' | 'archived';

export function Status({ status, changed }: { status: string | null; changed: boolean }) {
    if (!status) return null;
    return (
        <>
            <span className={`badge ${status}`}>{status}</span>
            {changed ? <span className="badge changed">unpublished edits</span> : null}
        </>
    );
}

export default function ResourceIndex(props: { resource: Resource; items: Item[]; options: Options }) {
    // Another collection starts with an empty search and selection.
    return <List key={props.resource.key} {...props} />;
}

function List({ resource, items, options }: { resource: Resource; items: Item[]; options: Options }) {
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<Filter>('all');
    const [chosen, setChosen] = useState<number[]>([]);
    const base = `/admin/content/${resource.key}`;
    const needle = search.trim().toLowerCase();

    const show = (column: string, value: unknown) => {
        const field = resource.fields.find((f) => f.name === column);
        if (value === null || value === '') return '';
        if (typeof value === 'boolean') return value ? field?.label ?? 'Yes' : '';
        const list = field?.source ? options[field.source] : field?.options;
        return list?.find((o) => o.value === value)?.label ?? String(value);
    };
    const details = (item: Item) => resource.columns.map((c) => show(c, item.columns[c])).filter(Boolean).join(' · ');

    const matches = (item: Item, f: Filter) => f === 'all' || (f === 'changed' ? item.changed : item.status === f);
    const shown = items.filter((i) => matches(i, filter) && `${i.label} ${details(i)}`.toLowerCase().includes(needle));
    // Only what is both selected and on screen is acted on.
    const selected = chosen.filter((id) => shown.some((i) => i.id === id));
    const filtered = filter !== 'all' || needle !== '';

    const bulk = (action: string) => {
        if (action === 'delete' && !confirm(`Delete ${selected.length} ${selected.length === 1 ? 'record' : 'records'}? This cannot be undone.`)) return;
        router.post(`${base}/bulk`, { ids: selected, action }, { preserveScroll: true, onSuccess: () => setChosen([]) });
    };

    const row = (item: Item) => (
        <div className="record">
            <div className="record-side">
                {resource.fixed ? null : <input type="checkbox" aria-label={`Select ${item.label}`} checked={selected.includes(item.id)} onChange={(e) => setChosen(e.target.checked ? [...chosen, item.id] : chosen.filter((id) => id !== item.id))} />}
                <div>
                    <Link href={`${base}/${item.id}`} className="record-name">{item.label}</Link>
                    <p className="muted">{details(item)}</p>
                </div>
            </div>
            <div className="record-side">
                <Status status={item.status} changed={item.changed} />
                {item.untranslated ? <span className="badge">French missing</span> : null}
                {resource.publishable && (item.status !== 'published' || item.changed) ? (
                    <button type="button" className="btn" onClick={() => router.post(`${base}/${item.id}/publish`, {}, { preserveScroll: true })} aria-label={`Publish ${item.label}`}>Publish</button>
                ) : null}
                {resource.publishable && item.status === 'published' ? (
                    <button type="button" className="btn quiet" onClick={() => router.post(`${base}/${item.id}/unpublish`, {}, { preserveScroll: true })} aria-label={`Unpublish ${item.label}`}>Unpublish</button>
                ) : null}
            </div>
        </div>
    );

    const filters: [Filter, string][] = [['all', 'All'], ['published', 'Published'], ['draft', 'Drafts'], ['changed', 'Edited'], ['archived', 'Archived']];

    return (
        <AdminLayout title={resource.title} actions={resource.fixed ? null : <Link className="adm-btn adm-btn-main" href={`${base}/new`}><Plus size={16} aria-hidden />New {resource.singular}</Link>}>
            {resource.note ? <p className="adm-muted">{resource.note}</p> : null}
            <div className="adm-toolbar">
                <label className="adm-search">
                    <Search size={15} aria-hidden />
                    <span className="adm-sr">Search {resource.title}</span>
                    <input type="search" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
                </label>
                {resource.publishable ? (
                    <div className="adm-seg" role="group" aria-label="Filter by state">
                        {filters.filter(([key]) => key === 'all' || key === filter || items.some((i) => matches(i, key))).map(([key, label]) => (
                            <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>{label} {items.filter((i) => matches(i, key)).length}</button>
                        ))}
                    </div>
                ) : null}
            </div>

            {resource.fixed || !shown.length ? null : (
                <div className="state-bar">
                    <label className="check">
                        <input type="checkbox" checked={selected.length === shown.length} onChange={(e) => setChosen(e.target.checked ? shown.map((i) => i.id) : [])} />
                        {selected.length ? `${selected.length} selected` : 'Select all'}
                    </label>
                    {selected.length ? (
                        <>
                            {resource.publishable ? (
                                <>
                                    <button type="button" className="btn" onClick={() => bulk('publish')}>Publish selected</button>
                                    <button type="button" className="btn quiet" onClick={() => bulk('unpublish')}>Unpublish selected</button>
                                    <button type="button" className="btn quiet" onClick={() => bulk('archive')}>Archive selected</button>
                                </>
                            ) : null}
                            <button type="button" className="btn destructive" onClick={() => bulk('delete')}>Delete selected</button>
                        </>
                    ) : null}
                </div>
            )}

            {items.length === 0 ? (
                <div className="adm-empty"><strong>Nothing here yet.</strong>{resource.fixed ? null : <Link className="adm-btn" href={`${base}/new`}>New {resource.singular}</Link>}</div>
            ) : shown.length === 0 ? (
                <div className="adm-empty"><strong>Nothing matches.</strong><button type="button" className="adm-btn" onClick={() => { setSearch(''); setFilter('all'); }}>Show everything</button></div>
            ) : resource.orderable && !filtered ? (
                <SortableList items={items} id={(i) => i.id} label={(i) => i.label} onReorder={(next) => router.post(`${base}/reorder`, { ids: next.map((i) => i.id) }, { preserveScroll: true })}>
                    {row}
                </SortableList>
            ) : (
                <ul className="sort-list">{shown.map((item) => <li key={item.id} className="sort-row"><div className="sort-content">{row(item)}</div></li>)}</ul>
            )}
        </AdminLayout>
    );
}
