import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import {
    Activity, ArrowDown, ArrowUp, ArrowUpRight, Award, Bell, BookOpen, Briefcase, ChartColumn, ChevronDown, ChevronRight, Eye, EyeOff, FileText, Globe,
    FlaskConical, FolderKanban, GraduationCap, Image, Inbox, LayoutDashboard, Menu, Navigation, PanelLeftClose, PanelLeftOpen,
    MousePointerClick, Plus, Search, Settings, Sparkles, Trash2, Trophy, User, X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ComponentType, type FormEvent, type ReactNode } from 'react';
import { allProjects, person } from './content';
import { AudiencePage } from './dashboard/Audience';
import { InteractionsPage } from './dashboard/Interactions';
import { Overview } from './dashboard/Overview';
import { PageViewsPage } from './dashboard/PageViews';
import { Head } from './dashboard/parts';
import { TrafficPage } from './dashboard/Traffic';
import { allPhotos } from './photos';
import { ResearchEditor } from './ResearchEditor';
import { dismiss, remove, save, setBlocks, setDraft, SINGULAR, toast, useStore, type CollectionKey, type Entry } from './store';
import { ThemeSwitch } from './ui';
import './admin.css';

export type Variant = 'a' | 'b' | 'c';
type Icon = ComponentType<{ size?: number; 'aria-hidden'?: boolean }>;
type NavEntry = { key: string; label: string; Icon: Icon };

const GROUPS: { label: string; items: NavEntry[] }[] = [
    { label: 'Analytics', items: [
        { key: 'traffic', label: 'Traffic', Icon: Activity }, { key: 'page-views', label: 'Page views', Icon: ChartColumn },
        { key: 'interactions', label: 'Interactions', Icon: MousePointerClick }, { key: 'audience', label: 'Audience', Icon: Globe },
    ] },
    { label: 'Content', items: [
        { key: 'projects', label: 'Projects', Icon: FolderKanban }, { key: 'research', label: 'Research', Icon: FlaskConical },
        { key: 'publications', label: 'Publications', Icon: BookOpen }, { key: 'certifications', label: 'Certifications', Icon: Award },
        { key: 'experience', label: 'Experience', Icon: Briefcase }, { key: 'education', label: 'Education', Icon: GraduationCap },
        { key: 'achievements', label: 'Achievements', Icon: Trophy },
    ] },
    { label: 'Identity', items: [{ key: 'profile', label: 'Profile', Icon: User }, { key: 'skills', label: 'Skills', Icon: Sparkles }] },
    { label: 'Site', items: [{ key: 'pages', label: 'Pages', Icon: FileText }, { key: 'navigation', label: 'Navigation', Icon: Navigation }, { key: 'media', label: 'Media', Icon: Image }] },
    { label: 'Inbox', items: [{ key: 'messages', label: 'Messages', Icon: Inbox }] },
    { label: 'System', items: [{ key: 'settings', label: 'Settings', Icon: Settings }] },
];
const ALL = [{ key: '', label: 'Overview', Icon: LayoutDashboard }, ...GROUPS.flatMap((g) => g.items)];
const EMPTY: Partial<Record<CollectionKey, string>> = {
    publications: 'Nothing is published yet. Add a publication only once it exists: title, venue, year and a link a reader can check.',
    certifications: 'No certifications yet. Add the title, issuer, date, credential ID, verification link and the certificate image; the public page builds its gallery from these.',
};
const isCollection = (key: string): key is CollectionKey => key in SINGULAR;

export default function Admin({ variant, route }: { variant: Variant; route: string[] }) {
    const [section = '', item] = route;
    const [drawer, setDrawer] = useState(false);
    const [slim, setSlim] = useState(false);
    const [palette, setPalette] = useState(false);
    const [loading, setLoading] = useState(false);
    const base = `#/${variant}/admin`;
    const current = ALL.find((x) => x.key === section) ?? ALL[0];
    const first = useRef(true);

    useEffect(() => {
        setDrawer(false);
        scrollTo({ top: 0, behavior: 'instant' });
        if (first.current) { first.current = false; return; }
        // Stands in for the server round trip so the loading state can be judged.
        setLoading(true);
        const t = setTimeout(() => setLoading(false), 280);
        return () => clearTimeout(t);
    }, [section]);

    useEffect(() => {
        const key = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(true); }
            if (e.key === 'Escape') setDrawer(false);
        };
        addEventListener('keydown', key);
        return () => removeEventListener('keydown', key);
    }, []);

    return (
        <div className={`adm adm-${variant}`} data-slim={slim} data-drawer={drawer}>
            <Sidebar base={base} section={section} slim={slim} onSlim={() => setSlim(!slim)} onClose={() => setDrawer(false)} />
            <button type="button" className="adm-scrim" aria-label="Close menu" onClick={() => setDrawer(false)} tabIndex={drawer ? 0 : -1} />
            <div className="adm-main">
                <header className="adm-top">
                    <button type="button" className="adm-icon adm-burger" aria-label="Open menu" aria-expanded={drawer} onClick={() => setDrawer(true)}><Menu size={19} aria-hidden /></button>
                    <nav aria-label="Breadcrumb" className="adm-crumbs">
                        <a href={base}>Dashboard</a>
                        {section ? <><ChevronRight size={14} aria-hidden /><a href={`${base}/${section}`} aria-current={item ? undefined : 'page'}>{current.label}</a></> : null}
                        {item && isCollection(section) ? <><ChevronRight size={14} aria-hidden /><span aria-current="page">Edit</span></> : null}
                    </nav>
                    <button type="button" className="adm-searchbtn" onClick={() => setPalette(true)}><Search size={16} aria-hidden /><span>Search or jump to…</span><kbd>Ctrl K</kbd></button>
                    <ThemeSwitch scope="admin" />
                    <Menuish label="Notifications" trigger={<Bell size={18} aria-hidden />}>
                        <p className="adm-pop-title">Notifications</p>
                        <p className="adm-muted">You are all caught up. New contact messages appear here.</p>
                    </Menuish>
                    <Menuish label="Account" trigger={<span className="adm-avatar"><img src={person.portrait} alt="" style={{ objectPosition: '50% 0' }} /></span>}>
                        <p className="adm-pop-title">{person.name}</p>
                        <a href={`${base}/profile`}>Profile</a>
                        <a href={`${base}/settings`}>Settings</a>
                        <a href={`#/${variant}`}>View public site</a>
                        <button type="button" onClick={() => toast('Sign out is not part of the prototype.')}>Sign out</button>
                    </Menuish>
                </header>
                <main className="adm-body">
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div key={section} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                            {loading ? <Skeleton /> : <Screen variant={variant} base={base} section={section} item={item} />}
                        </motion.div>
                    </AnimatePresence>
                </main>
            </div>
            <Palette open={palette} onClose={() => setPalette(false)} base={base} />
            <Toasts />
        </div>
    );
}

function Sidebar({ base, section, slim, onSlim, onClose }: { base: string; section: string; slim: boolean; onSlim: () => void; onClose: () => void }) {
    const { collections } = useStore();
    const [closed, setClosed] = useState<string[]>([]);
    const link = ({ key, label, Icon }: NavEntry) => {
        const drafts = isCollection(key) ? collections[key].filter((x) => x.draft).length : 0;
        return (
            <li key={key}>
                <a href={key ? `${base}/${key}` : base} aria-current={section === key ? 'page' : undefined} title={label}>
                    {section === key ? <motion.span layoutId="adm-active" className="adm-active" transition={{ type: 'spring', stiffness: 460, damping: 38 }} /> : null}
                    <Icon size={17} aria-hidden />
                    <span>{label}</span>
                    {drafts ? <em title={`${drafts} unpublished`}>{drafts}</em> : null}
                </a>
            </li>
        );
    };
    return (
        <aside className="adm-side">
            <div className="adm-brand">
                <a href={base}><span className="adm-mark">RT</span><strong>Studio</strong></a>
                <button type="button" className="adm-icon adm-slim" aria-label={slim ? 'Expand sidebar' : 'Collapse sidebar'} onClick={onSlim}>{slim ? <PanelLeftOpen size={17} aria-hidden /> : <PanelLeftClose size={17} aria-hidden />}</button>
                <button type="button" className="adm-icon adm-close" aria-label="Close menu" onClick={onClose}><X size={17} aria-hidden /></button>
            </div>
            <LayoutGroup id="adm-side">
                <nav aria-label="Dashboard">
                    <ul>{link(ALL[0])}</ul>
                    {GROUPS.map((group) => {
                        const open = slim || !closed.includes(group.label) || group.items.some((x) => x.key === section);
                        return (
                            <div key={group.label} className="adm-group" data-open={open}>
                                <button type="button" aria-expanded={open} onClick={() => setClosed(open ? [...closed, group.label] : closed.filter((x) => x !== group.label))}>
                                    {group.label}<ChevronDown size={14} aria-hidden />
                                </button>
                                <div className="adm-group-body"><ul inert={!open}>{group.items.map(link)}</ul></div>
                            </div>
                        );
                    })}
                </nav>
            </LayoutGroup>
            <a className="adm-view" href={base.replace('/admin', '')}><ArrowUpRight size={16} aria-hidden /><span>View site</span></a>
        </aside>
    );
}

/** A small popover menu that closes on Escape or a click elsewhere. */
function Menuish({ label, trigger, children }: { label: string; trigger: ReactNode; children: ReactNode }) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!open) return;
        const away = (e: Event) => !ref.current?.contains(e.target as Node) && setOpen(false);
        const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
        addEventListener('pointerdown', away);
        addEventListener('keydown', key);
        addEventListener('hashchange', () => setOpen(false), { once: true });
        return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', key); };
    }, [open]);
    return (
        <div className="adm-menu" ref={ref}>
            <button type="button" className="adm-icon" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}>{trigger}</button>
            <AnimatePresence>
                {open ? <motion.div className="adm-pop" initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }}>{children}</motion.div> : null}
            </AnimatePresence>
        </div>
    );
}

/** Native dialog: focus is trapped and Escape closes it without extra code. */
function Dialog({ open, onClose, className, label, children }: { open: boolean; onClose: () => void; className: string; label: string; children: ReactNode }) {
    const ref = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const d = ref.current;
        if (!d) return;
        if (open && !d.open) d.showModal();
        if (!open && d.open) d.close();
    }, [open]);
    return (
        <dialog ref={ref} className={className} aria-label={label} onClose={onClose} onPointerDown={(e) => e.target === ref.current && onClose()}>
            {open ? <div className="adm-dialog-body">{children}</div> : null}
        </dialog>
    );
}

function Palette({ open, onClose, base }: { open: boolean; onClose: () => void; base: string }) {
    const { collections } = useStore();
    const [query, setQuery] = useState('');
    useEffect(() => setQuery(''), [open]);
    const results = [
        ...ALL.map((x) => ({ label: x.label, hint: 'Go to', href: x.key ? `${base}/${x.key}` : base })),
        ...(Object.keys(collections) as CollectionKey[]).flatMap((k) => collections[k].map((x) => ({ label: x.title, hint: SINGULAR[k], href: `${base}/${k}/${x.id}` }))),
    ].filter((x) => x.label.toLowerCase().includes(query.toLowerCase())).slice(0, 8);
    const go = (href: string) => { location.hash = href; onClose(); };
    return (
        <Dialog open={open} onClose={onClose} className="adm-palette" label="Search">
            <form onSubmit={(e) => { e.preventDefault(); if (results[0]) go(results[0].href); }}>
                <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search content or jump to a page" aria-label="Search" />
            </form>
            <ul>
                {results.map((r) => <li key={r.href}><button type="button" onClick={() => go(r.href)}><span>{r.label}</span><em>{r.hint}</em></button></li>)}
                {results.length ? null : <li className="adm-muted">No match for “{query}”.</li>}
            </ul>
        </Dialog>
    );
}

function Toasts() {
    const { toasts } = useStore();
    const ref = useRef<HTMLDivElement>(null);
    // A popover sits in the top layer, so messages stay visible above an open drawer.
    useEffect(() => {
        const el = ref.current;
        if (!el?.showPopover || !toasts.length) return;
        if (el.matches(':popover-open')) el.hidePopover();
        el.showPopover();
    }, [toasts.length]);
    return (
        <div className="adm-toasts" role="status" popover="manual" ref={ref}>
            <AnimatePresence>
                {toasts.map((t) => (
                    <motion.div key={t.id} layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }}>
                        <span>{t.text}</span>
                        {t.undo ? <button type="button" onClick={() => { t.undo?.(); dismiss(t.id); }}>Undo</button> : null}
                        <button type="button" aria-label="Dismiss" onClick={() => dismiss(t.id)}><X size={14} aria-hidden /></button>
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    );
}

const Skeleton = () => (
    <div className="adm-skeleton" aria-busy="true" aria-label="Loading">
        <span /><span /><span /><span /><span />
    </div>
);

const Status = ({ draft }: { draft: boolean }) => <span className="adm-status" data-draft={draft}>{draft ? 'Draft' : 'Published'}</span>;

function Screen({ variant, base, section, item }: { variant: Variant; base: string; section: string; item?: string }) {
    const site = variant === 'c' ? 'c' : 'a';
    if (!section) return <Overview base={base} site={site} />;
    if (section === 'traffic') return <TrafficPage site={site} />;
    if (section === 'page-views') return <PageViewsPage site={site} />;
    if (section === 'interactions') return <InteractionsPage site={site} />;
    if (section === 'audience') return <AudiencePage site={site} />;
    if (isCollection(section)) return <Collection key={section} variant={variant} base={base} name={section} item={item} />;
    if (section === 'pages' || section === 'navigation') return <Composer navigation={section === 'navigation'} />;
    if (section === 'media') return <Media />;
    if (section === 'messages') return (
        <>
            <Head title="Messages" sub="From the contact form" />
            <div className="adm-empty"><Inbox size={30} aria-hidden /><h2>No messages yet</h2><p>Messages sent through the contact form arrive here, unread ones first, with reply and archive actions.</p></div>
        </>
    );
    if (section === 'profile') return <Profile />;
    return <SettingsScreen />;
}

/* ---------------- Collections: three presentations of the same data and actions ---------------- */

function Collection({ variant, base, name, item }: { variant: Variant; base: string; name: CollectionKey; item?: string }) {
    const { collections } = useStore();
    const all = collections[name];
    const [query, setQuery] = useState('');
    const [status, setStatus] = useState<'all' | 'published' | 'draft'>('all');
    const [sort, setSort] = useState<'order' | 'title'>('order');
    const [selected, setSelected] = useState<string[]>([]);
    const [confirm, setConfirm] = useState<string[] | null>(null);
    const label = ALL.find((x) => x.key === name)!.label;
    const list = `${base}/${name}`;
    let rows = all.filter((x) => (status === 'all' || x.draft === (status === 'draft')) && `${x.title} ${x.summary}`.toLowerCase().includes(query.toLowerCase()));
    if (sort === 'title') rows = [...rows].sort((a, b) => a.title.localeCompare(b.title));

    const creating = item === 'new';
    const editing = creating ? { id: '', title: '', summary: '', meta: '', tags: [], draft: true, updated: null } : all.find((x) => x.id === item);
    const close = () => (location.hash = list);
    const editor = (preview: boolean) => {
        if (!editing) return null;
        const actions = { entry: editing, preview, onDone: (id: string) => (location.hash = `${list}/${id}`), onDelete: () => setConfirm([editing.id]) };
        return name === 'research' ? <ResearchEditor key={item} {...actions} /> : <Editor key={item} name={name} {...actions} />;
    };

    const toolbar = all.length ? (
        <div className="adm-toolbar">
            <label className="adm-search"><Search size={15} aria-hidden /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${label.toLowerCase()}`} aria-label={`Search ${label.toLowerCase()}`} /></label>
            <div className="adm-seg" role="group" aria-label="Status">
                {(['all', 'published', 'draft'] as const).map((s) => <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)}>{s[0].toUpperCase() + s.slice(1)}</button>)}
            </div>
            <select value={sort} onChange={(e) => setSort(e.target.value as 'order' | 'title')} aria-label="Sort by"><option value="order">Site order</option><option value="title">Title A–Z</option></select>
        </div>
    ) : null;

    const empty = !all.length ? (
        <div className="adm-empty">
            <Award size={30} aria-hidden />
            <h2>No {label.toLowerCase()} yet</h2>
            <p>{EMPTY[name] ?? `Add your first ${SINGULAR[name]}.`}</p>
            <a className="adm-btn adm-btn-main" href={`${list}/new`}><Plus size={16} aria-hidden />New {SINGULAR[name]}</a>
        </div>
    ) : !rows.length ? (
        <div className="adm-empty"><h2>Nothing matches</h2><button type="button" className="adm-btn" onClick={() => { setQuery(''); setStatus('all'); }}>Clear filters</button></div>
    ) : null;

    return (
        <>
            <Head title={label} sub={`${all.filter((x) => !x.draft).length} published · ${all.filter((x) => x.draft).length} draft`}>
                <a className="adm-btn adm-btn-main" href={`${list}/new`}><Plus size={16} aria-hidden />New {SINGULAR[name]}</a>
            </Head>

            {/* B keeps the list beside a full document editor. */}
            {variant === 'b' ? (
                <div className="adm-split" data-editing={!!editing}>
                    <div className="adm-split-list">
                        {toolbar}
                        {empty ?? (
                            <ul>{rows.map((x) => (
                                <li key={x.id}><a href={`${list}/${x.id}`} aria-current={x.id === item ? 'true' : undefined}><strong>{x.title}</strong><span>{x.meta}</span><Status draft={x.draft} /></a></li>
                            ))}</ul>
                        )}
                    </div>
                    <div className="adm-split-doc">
                        {editing ? <><a className="adm-back" href={list}>← Back to list</a>{editor(false)}</> : <div className="adm-empty"><h2>Select an entry</h2><p>Its document opens here, next to the list.</p></div>}
                    </div>
                </div>
            ) : (
                <>
                    {toolbar}
                    {empty ?? (variant === 'a' ? (
                        <ul className="adm-covers">
                            <AnimatePresence initial={false}>
                                {rows.map((x) => (
                                    <motion.li key={x.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}>
                                        <a href={`${list}/${x.id}`} className="adm-cover" data-pillar={allProjects.find((p) => p.slug === x.id)?.pillars[0]}><span>{allProjects.find((p) => p.slug === x.id)?.mark ?? x.research?.nature.split(' ')[0] ?? x.title.split(' ')[0]}</span><small>No image yet</small></a>
                                        <div className="adm-cover-body">
                                            <a href={`${list}/${x.id}`}>{x.title}</a>
                                            <span>{x.meta}</span>
                                            <div>
                                                <Status draft={x.draft} />
                                                <button type="button" className="adm-link" onClick={() => setDraft(name, [x.id], !x.draft)}>{x.draft ? 'Publish' : 'Unpublish'}</button>
                                            </div>
                                        </div>
                                    </motion.li>
                                ))}
                            </AnimatePresence>
                        </ul>
                    ) : (
                        <>
                            <AnimatePresence>
                                {selected.length ? (
                                    <motion.div className="adm-bulk" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                                        <div>
                                            <strong>{selected.length} selected</strong>
                                            <button type="button" className="adm-btn" onClick={() => { setDraft(name, selected, false); setSelected([]); }}>Publish</button>
                                            <button type="button" className="adm-btn" onClick={() => { setDraft(name, selected, true); setSelected([]); }}>Unpublish</button>
                                            <button type="button" className="adm-btn adm-danger" onClick={() => setConfirm(selected)}>Delete</button>
                                        </div>
                                    </motion.div>
                                ) : null}
                            </AnimatePresence>
                            <div className="adm-tablewrap">
                                <table>
                                    <thead>
                                        <tr>
                                            <th><input type="checkbox" aria-label="Select all" checked={rows.length > 0 && rows.every((x) => selected.includes(x.id))} onChange={(e) => setSelected(e.target.checked ? rows.map((x) => x.id) : [])} /></th>
                                            <th>Title</th><th>Details</th><th>Status</th><th><span className="adm-sr">Actions</span></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rows.map((x) => (
                                            <tr key={x.id} data-selected={selected.includes(x.id)}>
                                                <td><input type="checkbox" aria-label={`Select ${x.title}`} checked={selected.includes(x.id)} onChange={(e) => setSelected(e.target.checked ? [...selected, x.id] : selected.filter((i) => i !== x.id))} /></td>
                                                <td><a href={`${list}/${x.id}`}>{x.title}</a></td>
                                                <td>{x.meta}</td>
                                                <td><Status draft={x.draft} /></td>
                                                <td><button type="button" className="adm-link" onClick={() => setDraft(name, [x.id], !x.draft)}>{x.draft ? 'Publish' : 'Unpublish'}</button></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    ))}
                    <Dialog open={!!editing} onClose={close} className={`adm-drawer${variant === 'c' ? ' adm-drawer-wide' : ''}`} label={`Edit ${SINGULAR[name]}`}>
                        <button type="button" className="adm-icon adm-drawer-close" aria-label="Close editor" onClick={close}><X size={18} aria-hidden /></button>
                        {editor(variant === 'c')}
                    </Dialog>
                </>
            )}
            {all.length ? <p className="adm-pager">Showing {rows.length} of {all.length}<button type="button" className="adm-btn" disabled>Previous</button><button type="button" className="adm-btn" disabled>Next</button></p> : null}

            <Dialog open={!!confirm} onClose={() => setConfirm(null)} className="adm-confirm" label="Confirm deletion">
                <h2>Delete {confirm?.length === 1 ? 'this entry' : `${confirm?.length} entries`}?</h2>
                <p>It disappears from the site as soon as it is deleted.</p>
                <div>
                    <button type="button" className="adm-btn" onClick={() => setConfirm(null)}>Keep</button>
                    <button type="button" className="adm-btn adm-danger" onClick={() => { remove(name, confirm!); setSelected([]); setConfirm(null); if (item) close(); }}>Delete</button>
                </div>
            </Dialog>
        </>
    );
}

function Editor({ name, entry, preview, onDone, onDelete }: { name: CollectionKey; entry: Entry; preview: boolean; onDone: (id: string) => void; onDelete: () => void }) {
    const [form, setForm] = useState(entry);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [showPreview, setShowPreview] = useState(preview);
    const dirty = JSON.stringify([form.title, form.summary, form.meta]) !== JSON.stringify([entry.title, entry.summary, entry.meta]);
    useEffect(() => setForm((f) => ({ ...f, draft: entry.draft })), [entry.draft]);
    const set = (key: 'title' | 'summary' | 'meta') => (e: { target: { value: string } }) => { setForm({ ...form, [key]: e.target.value }); setError(''); };

    const commit = (draft: boolean) => {
        if (!form.title.trim()) return setError('A title is needed before this can be saved.');
        setSaving(true);
        setTimeout(() => {
            const id = form.id || form.title.toLowerCase().replace(/\W+/g, '-');
            save(name, { ...form, id, draft });
            setSaving(false);
            setForm((f) => ({ ...f, id, draft }));
            toast(draft ? 'Draft saved' : 'Published');
            if (!entry.id) onDone(id);
        }, 500);
    };
    const submit = (e: FormEvent) => { e.preventDefault(); commit(form.draft); };

    return (
        <form className="adm-editor" data-preview={showPreview} onSubmit={submit} noValidate>
            <header>
                <h2>{entry.id ? form.title || 'Untitled' : `New ${SINGULAR[name]}`}</h2>
                <p><Status draft={form.draft} /><span className="adm-muted" role="status">{saving ? 'Saving…' : dirty ? 'Unsaved changes' : entry.updated ? 'Saved' : ''}</span></p>
            </header>
            <div className="adm-editor-cols">
                <div className="adm-fields">
                    <fieldset>
                        <legend>Basics</legend>
                        <label>Title<input value={form.title} onChange={set('title')} aria-invalid={!!error} autoFocus={!entry.id} />{error ? <em role="alert">{error}</em> : null}</label>
                        <label>Summary<textarea rows={4} value={form.summary} onChange={set('summary')} /></label>
                    </fieldset>
                    <fieldset>
                        <legend>Details</legend>
                        <label>Type, period or status<input value={form.meta} onChange={set('meta')} /></label>
                        {form.tags.length ? <div className="adm-tags">{form.tags.map((t) => <span key={t}>{t}</span>)}</div> : null}
                        <div className="adm-drop"><Image size={20} aria-hidden />Cover image<small>Chosen from the media library</small></div>
                    </fieldset>
                </div>
                {showPreview ? (
                    <aside className="adm-preview" aria-label="Preview">
                        <p className="adm-muted">Preview</p>
                        <div><small>{form.meta || 'Details'}</small><h3>{form.title || 'Title'}</h3><p>{form.summary || 'Summary'}</p></div>
                    </aside>
                ) : null}
            </div>
            <footer>
                {entry.id ? <button type="button" className="adm-icon adm-danger" aria-label="Delete" onClick={onDelete}><Trash2 size={17} aria-hidden /></button> : null}
                <button type="button" className="adm-btn" onClick={() => setShowPreview(!showPreview)} aria-pressed={showPreview}><Eye size={15} aria-hidden />Preview</button>
                <span />
                <button type="button" className="adm-btn" disabled={saving} onClick={() => commit(true)}>{form.draft ? 'Save draft' : 'Unpublish'}</button>
                <button type="button" className="adm-btn adm-btn-main" disabled={saving} onClick={() => commit(false)}>{form.draft ? 'Publish' : 'Save'}</button>
            </footer>
        </form>
    );
}

/* ---------------- Page composition, navigation, media, profile, settings ---------------- */

function Composer({ navigation }: { navigation: boolean }) {
    const { blocks } = useStore();
    const move = (i: number, by: number) => {
        const next = [...blocks];
        [next[i], next[i + by]] = [next[i + by], next[i]];
        setBlocks(next);
    };
    return (
        <>
            <Head title={navigation ? 'Navigation' : 'Pages · Home'} sub={navigation ? 'Order and visibility of the menu' : 'Order and visibility of the homepage sections'}>
                <button type="button" className="adm-btn adm-btn-main" onClick={() => toast('Saved as draft. The public site is unchanged until you publish.')}>Save draft</button>
            </Head>
            <div className="adm-composer">
            <ol className="adm-blocks">
                {blocks.map((b, i) => (
                    <motion.li key={b.id} layout transition={{ type: 'spring', stiffness: 480, damping: 40 }} data-off={!b.visible}>
                        <span>{i + 1}</span>
                        <strong>{b.label}</strong>
                        <button type="button" className="adm-icon" aria-label={`Move ${b.label} up`} disabled={!i} onClick={() => move(i, -1)}><ArrowUp size={16} aria-hidden /></button>
                        <button type="button" className="adm-icon" aria-label={`Move ${b.label} down`} disabled={i === blocks.length - 1} onClick={() => move(i, 1)}><ArrowDown size={16} aria-hidden /></button>
                        <button type="button" className="adm-icon" aria-pressed={!b.visible} aria-label={`${b.visible ? 'Hide' : 'Show'} ${b.label}`} onClick={() => setBlocks(blocks.map((x) => (x.id === b.id ? { ...x, visible: !x.visible } : x)))}>{b.visible ? <Eye size={16} aria-hidden /> : <EyeOff size={16} aria-hidden />}</button>
                    </motion.li>
                ))}
            </ol>
            <aside className="adm-outline" aria-label={navigation ? 'Menu as visitors will see it' : 'Homepage as visitors will see it'}>
                <h2>{navigation ? 'The menu, as visitors will see it' : 'The homepage, from top to bottom'}</h2>
                <ol data-menu={navigation}>
                    {blocks.filter((b) => b.visible).map((b) => <motion.li key={b.id} layout transition={{ type: 'spring', stiffness: 480, damping: 40 }}>{b.label}</motion.li>)}
                </ol>
                <p className="adm-muted">{blocks.some((b) => !b.visible) ? `Hidden: ${blocks.filter((b) => !b.visible).map((b) => b.label).join(', ')}.` : 'Nothing is hidden.'}</p>
            </aside>
            </div>
            <p className="adm-muted">The existing block page builder keeps all its block types. This screen only shows how it would look in the new dashboard.</p>
        </>
    );
}

function Media() {
    return (
        <>
            <Head title="Media" sub={`${allPhotos.length} photographs`}>
                <button type="button" className="adm-btn adm-btn-main" onClick={() => toast('Uploading is not part of the prototype.')}><Plus size={16} aria-hidden />Upload</button>
            </Head>
            <ul className="adm-media">
                {allPhotos.map((f) => <li key={f.src}><div><img src={f.src} alt={f.alt} loading="lazy" /></div><strong>{f.src.replace('photos/', '')}</strong><span>{f.caption}</span></li>)}
            </ul>
        </>
    );
}

function Profile() {
    return (
        <>
            <Head title="Profile" sub="Shown across the public site">
                <button type="button" className="adm-btn adm-btn-main" onClick={() => toast('Profile saved as draft')}>Save draft</button>
            </Head>
            <form className="adm-fields adm-page-form" onSubmit={(e) => e.preventDefault()}>
                <fieldset><legend>Identity</legend>
                    <label>Name<input defaultValue={person.name} /></label>
                    <label>Headline<input defaultValue={person.headline} /></label>
                    <label>Introduction<textarea rows={3} defaultValue={person.line} /></label>
                </fieldset>
                <fieldset><legend>Where and what now</legend>
                    <label>Location<input defaultValue={person.location} /></label>
                    <label>Currently<textarea rows={2} defaultValue={person.now} /></label>
                    <label>GitHub<input type="url" defaultValue={person.github} /></label>
                    <label>LinkedIn<input type="url" defaultValue={person.linkedin} /></label>
                </fieldset>
            </form>
        </>
    );
}

function SettingsScreen() {
    return (
        <>
            <Head title="Settings" sub="Site defaults">
                <button type="button" className="adm-btn adm-btn-main" onClick={() => toast('Settings saved')}>Save</button>
            </Head>
            <form className="adm-fields adm-page-form" onSubmit={(e) => e.preventDefault()}>
                <fieldset><legend>Appearance</legend>
                    <label>Default theme<select defaultValue="system"><option value="system">Follow the visitor’s system</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
                    <label>Default navigation<select defaultValue="horizontal"><option value="horizontal">Top bar</option><option value="vertical">Side rail</option></select></label>
                </fieldset>
                <fieldset><legend>Languages</legend>
                    <label className="adm-check"><input type="checkbox" defaultChecked />English</label>
                    <label className="adm-check"><input type="checkbox" defaultChecked />French</label>
                </fieldset>
            </form>
        </>
    );
}
