import { Link, router, useForm } from '@inertiajs/react';
import AdminLayout from '../../layouts/AdminLayout';
import { Status } from './ResourceIndex';

type PageRow = { id: number; title: string; slug: string; system: string | null; status: string; changed: boolean };
type Template = { id: number; name: string; description: string | null };

const slugify = (value: string) => value.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function Pages({ pages, templates }: { pages: PageRow[]; templates: Template[] }) {
    const form = useForm({ title: '', slug: '', template_id: '' });
    return (
        <AdminLayout title="Custom pages">
            <p className="adm-muted">Extra pages built from blocks. The home, About and section pages take their words from Page texts, Profile and the collections.</p>
            {pages.length ? null : <div className="adm-empty"><strong>No custom page yet.</strong></div>}
            <ul className="sort-list">
                {pages.map((p) => (
                    <li key={p.id} className="sort-row">
                        <div className="sort-content record">
                            <div>
                                <Link href={`/admin/pages/${p.id}`} className="record-name">{p.title}</Link>
                                <p className="muted">/{p.slug}</p>
                            </div>
                            <div className="record-side"><Status status={p.status} changed={p.changed} /></div>
                        </div>
                    </li>
                ))}
            </ul>

            <h2>New page</h2>
            <form className="editor" onSubmit={(e) => { e.preventDefault(); form.post('/admin/pages'); }}>
                <div className="form-row">
                    <label htmlFor="title">Title</label>
                    <input id="title" required value={form.data.title} onChange={(e) => form.setData((d) => ({ ...d, title: e.target.value, slug: d.slug === slugify(d.title) ? slugify(e.target.value) : d.slug }))} />
                    {form.errors.title ? <p className="error">{form.errors.title}</p> : null}
                </div>
                <div className="form-row">
                    <label htmlFor="slug">Address slug</label>
                    <input id="slug" required value={form.data.slug} onChange={(e) => form.setData('slug', e.target.value)} />
                    {form.errors.slug ? <p className="error">{form.errors.slug}</p> : null}
                </div>
                <div className="form-row">
                    <label htmlFor="template">Start from</label>
                    <select id="template" value={form.data.template_id} onChange={(e) => form.setData('template_id', e.target.value)}>
                        <option value="">A blank page</option>
                        {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                </div>
                <button type="submit" className="btn primary" disabled={form.processing}>Create draft page</button>
            </form>

            <h2>Templates</h2>
            <ul className="sort-list">
                {templates.map((t) => (
                    <li key={t.id} className="sort-row">
                        <div className="sort-content record">
                            <div><span className="record-name">{t.name}</span><p className="muted">{t.description}</p></div>
                            <button type="button" className="btn quiet" onClick={() => confirm(`Delete the template “${t.name}”?`) && router.delete(`/admin/templates/${t.id}`)}>Delete</button>
                        </div>
                    </li>
                ))}
            </ul>
        </AdminLayout>
    );
}
