import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Activity, ArrowUpRight, Award, Bell, BookOpen, Briefcase, Building2, ChartColumn, ChevronDown, ChevronRight, FileText, FlaskConical, FolderKanban,
    FolderTree, Globe, GraduationCap, HandHeart, History, Image, Images, Inbox, LayoutDashboard, Layers, Link2, Menu, MousePointerClick, Navigation,
    PanelLeftClose, PanelLeftOpen, PenLine, ScrollText, Search, Settings, Sparkles, Trophy, Type, User, Users, X, type LucideIcon,
} from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { request } from '../components/admin/http';
import { ThemeSwitch } from '../site/ui';
import type { SharedProps } from '../types';

type Entry = { href: string; label: string; Icon: LucideIcon };
const content = (key: string) => `/admin/content/${key}`;

const OVERVIEW: Entry = { href: '/admin', label: 'Overview', Icon: LayoutDashboard };
const GROUPS: { label: string; items: Entry[] }[] = [
    { label: 'Analytics', items: [
        { href: '/admin/analytics', label: 'Audience overview', Icon: ChartColumn }, { href: '/admin/analytics/traffic', label: 'Traffic', Icon: Activity },
        { href: '/admin/analytics/page-views', label: 'Page views', Icon: ScrollText }, { href: '/admin/analytics/interactions', label: 'Interactions', Icon: MousePointerClick },
        { href: '/admin/analytics/audience', label: 'Audience', Icon: Globe },
    ] },
    { label: 'Work', items: [
        { href: content('projects'), label: 'Projects', Icon: FolderKanban }, { href: content('research'), label: 'Research', Icon: FlaskConical },
        { href: content('publications'), label: 'Scientific outputs', Icon: BookOpen }, { href: content('organisations'), label: 'Organisations', Icon: Building2 },
        { href: content('people'), label: 'People', Icon: Users },
    ] },
    { label: 'Path', items: [
        { href: content('experiences'), label: 'Experience', Icon: Briefcase }, { href: content('education'), label: 'Education', Icon: GraduationCap },
        { href: content('certifications'), label: 'Certifications', Icon: Award }, { href: content('achievements'), label: 'Achievements', Icon: Trophy },
        { href: content('involvements'), label: 'Community', Icon: HandHeart },
    ] },
    { label: 'Identity', items: [
        { href: '/admin/profile', label: 'Profile', Icon: User }, { href: content('pillars'), label: 'Pillars', Icon: Layers },
        { href: content('story-chapters'), label: 'Beyond the CV', Icon: PenLine }, { href: content('skills'), label: 'Skills and tools', Icon: Sparkles },
        { href: content('documents'), label: 'CV and documents', Icon: FileText }, { href: content('social-links'), label: 'Social links', Icon: Link2 },
    ] },
    { label: 'Site', items: [
        { href: '/admin/copy', label: 'Page texts', Icon: Type }, { href: '/admin/pages', label: 'Custom pages', Icon: FileText },
        { href: content('navigation'), label: 'Navigation', Icon: Navigation }, { href: '/admin/media', label: 'Media', Icon: Images },
        { href: content('project-categories'), label: 'Project categories', Icon: FolderTree }, { href: content('skill-categories'), label: 'Skill categories', Icon: FolderTree },
    ] },
    { label: 'Inbox', items: [{ href: '/admin/messages', label: 'Messages', Icon: Inbox }] },
    { label: 'System', items: [
        { href: '/admin/settings', label: 'Settings', Icon: Settings }, { href: '/admin/activity', label: 'History', Icon: History },
    ] },
];
const ALL = [OVERVIEW, ...GROUPS.flatMap((g) => g.items)];

// Chosen by hand, so it stays from one screen to the next.
const remembered = { slim: false, closed: [] as string[] };

export default function AdminLayout({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
    const { url, props } = usePage<SharedProps>();
    const [drawer, setDrawer] = useState(false);
    const [slim, setSlim] = useState(remembered.slim);
    const [palette, setPalette] = useState(false);
    const path = url.split(/[?#]/)[0];
    // The longest matching address wins, so a record's editor keeps its list highlighted.
    const current = ALL.filter((e) => e.href === path || (e.href !== '/admin' && path.startsWith(`${e.href}/`))).sort((a, b) => b.href.length - a.href.length)[0];
    const errors = [...new Set(Object.values(props.errors ?? {}))];
    const unread = props.desk?.unread ?? 0;

    useEffect(() => setDrawer(false), [url]);
    useEffect(() => { remembered.slim = slim; }, [slim]);
    useEffect(() => {
        const key = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(true); }
            if (e.key === 'Escape') setDrawer(false);
        };
        addEventListener('keydown', key);
        return () => removeEventListener('keydown', key);
    }, []);

    return (
        <div className="adm adm-a" data-slim={slim} data-drawer={drawer}>
            <Head title={`${title} — Dashboard`} />
            <Sidebar current={current?.href} unread={unread} slim={slim} onSlim={() => setSlim(!slim)} onClose={() => setDrawer(false)} />
            <button type="button" className="adm-scrim" aria-label="Close menu" onClick={() => setDrawer(false)} tabIndex={drawer ? 0 : -1} />
            <div className="adm-main">
                <header className="adm-top">
                    <button type="button" className="adm-icon adm-burger" aria-label="Open menu" aria-expanded={drawer} onClick={() => setDrawer(true)}><Menu size={19} aria-hidden /></button>
                    <nav aria-label="Breadcrumb" className="adm-crumbs">
                        <Link href="/admin">Dashboard</Link>
                        {current && current.href !== '/admin' ? <><ChevronRight size={14} aria-hidden /><Link href={current.href} aria-current={path === current.href ? 'page' : undefined}>{current.label}</Link></> : null}
                        {current && path !== current.href ? <><ChevronRight size={14} aria-hidden /><span aria-current="page">{title}</span></> : null}
                    </nav>
                    <button type="button" className="adm-searchbtn" aria-label="Search or jump to… Ctrl K" onClick={() => setPalette(true)}><Search size={16} aria-hidden /><span>Search or jump to…</span><kbd>Ctrl K</kbd></button>
                    <ThemeSwitch scope="admin" />
                    <Popover label={unread ? `Notifications: ${unread} unread` : 'Notifications'} trigger={<><Bell size={18} aria-hidden />{unread ? <em className="adm-dot" aria-hidden /> : null}</>}>
                        <p className="adm-pop-title">Notifications</p>
                        {unread ? <Link href="/admin/messages">{unread} unread contact {unread === 1 ? 'message' : 'messages'}</Link> : <p className="adm-muted">You are all caught up. New contact messages appear here.</p>}
                    </Popover>
                    <Popover label="Account" trigger={<User size={18} aria-hidden />}>
                        <Link href="/admin/profile">Profile</Link>
                        <Link href="/admin/settings">Settings</Link>
                        <a href="/" target="_blank" rel="noreferrer">View public site</a>
                        <button type="button" onClick={() => router.post('/admin/logout')}>Sign out</button>
                    </Popover>
                </header>
                <main className="adm-body">
                    <motion.div key={path} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
                        {/* The analytics screens write their own page heading. */}
                        {path.startsWith('/admin/analytics') || path === '/admin' ? null : (
                            <div className="adm-head"><div><h1>{title}</h1></div><div className="adm-actions">{actions}</div></div>
                        )}
                        {errors.length ? (
                            <div className="alert" role="alert">
                                <strong>Please fix the following.</strong>
                                <ul>{errors.slice(0, 6).map((e) => <li key={e}>{e}</li>)}</ul>
                            </div>
                        ) : null}
                        {children}
                    </motion.div>
                </main>
            </div>
            <Palette open={palette} onClose={() => setPalette(false)} />
            <p className="flash" role="status">{props.flash?.status}</p>
        </div>
    );
}

function Sidebar({ current, unread, slim, onSlim, onClose }: { current?: string; unread: number; slim: boolean; onSlim: () => void; onClose: () => void }) {
    const [closed, setClosed] = useState(remembered.closed);
    useEffect(() => { remembered.closed = closed; }, [closed]);
    const link = ({ href, label, Icon }: Entry) => (
        <li key={href}>
            <Link href={href} aria-current={current === href ? 'page' : undefined} title={label}>
                {current === href ? <motion.span layoutId="adm-active" className="adm-active" transition={{ type: 'spring', stiffness: 460, damping: 38 }} /> : null}
                <Icon size={17} aria-hidden />
                <span>{label}</span>
                {href === '/admin/messages' && unread ? <em title={`${unread} unread`}>{unread}</em> : null}
            </Link>
        </li>
    );
    return (
        <aside className="adm-side">
            <div className="adm-brand">
                <Link href="/admin"><span className="adm-mark"><Image size={15} aria-hidden /></span><strong>Studio</strong></Link>
                <button type="button" className="adm-icon adm-slim" aria-label={slim ? 'Expand sidebar' : 'Collapse sidebar'} onClick={onSlim}>{slim ? <PanelLeftOpen size={17} aria-hidden /> : <PanelLeftClose size={17} aria-hidden />}</button>
                <button type="button" className="adm-icon adm-close" aria-label="Close menu" onClick={onClose}><X size={17} aria-hidden /></button>
            </div>
            <LayoutGroup id="adm-side">
                <nav aria-label="Dashboard">
                    <ul>{link(OVERVIEW)}</ul>
                    {GROUPS.map((group) => {
                        const open = slim || !closed.includes(group.label) || group.items.some((x) => x.href === current);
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
            <a className="adm-view" href="/" target="_blank" rel="noreferrer"><ArrowUpRight size={16} aria-hidden /><span>View site</span></a>
        </aside>
    );
}

/** A small popover menu that closes on Escape or a click elsewhere. */
function Popover({ label, trigger, children }: { label: string; trigger: ReactNode; children: ReactNode }) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!open) return;
        const away = (e: Event) => !ref.current?.contains(e.target as Node) && setOpen(false);
        const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
        addEventListener('pointerdown', away);
        addEventListener('keydown', key);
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

type Result = { label: string; hint: string; href: string };

/** Jump to a screen or to any record. A native dialog traps focus and closes on Escape. */
function Palette({ open, onClose }: { open: boolean; onClose: () => void }) {
    const ref = useRef<HTMLDialogElement>(null);
    const [query, setQuery] = useState('');
    const [records, setRecords] = useState<Result[]>([]);
    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (open && !dialog.open) {
            setQuery('');
            dialog.showModal();
            request<Result[]>('/admin/search.json').then(setRecords).catch(() => setRecords([]));
        }
        if (!open && dialog.open) dialog.close();
    }, [open]);
    const results = [...ALL.map((x) => ({ label: x.label, hint: 'Go to', href: x.href })), ...records]
        .filter((x) => x.label.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 8);
    const go = (href: string) => { onClose(); router.visit(href); };
    return (
        <dialog ref={ref} className="adm-palette" aria-label="Search" onClose={onClose} onPointerDown={(e) => e.target === ref.current && onClose()}>
            <form onSubmit={(e) => { e.preventDefault(); if (results[0]) go(results[0].href); }}>
                <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search content or jump to a screen" aria-label="Search" />
            </form>
            <ul>
                {results.map((r) => <li key={r.href}><button type="button" onClick={() => go(r.href)}><span>{r.label}</span><em>{r.hint}</em></button></li>)}
                {results.length ? null : <li className="adm-muted">No match for “{query}”.</li>}
            </ul>
        </dialog>
    );
}
