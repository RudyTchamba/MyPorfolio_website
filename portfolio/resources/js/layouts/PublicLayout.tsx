import { Head, router, usePage } from '@inertiajs/react';
import { Award, Briefcase, ExternalLink, FileText, FlaskConical, FolderKanban, GraduationCap, Home, Mail, Menu, Trophy, User, X, type LucideIcon } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import VisitorAnalytics, { ConsentSettings } from '../analytics/VisitorAnalytics';
import { useI18n } from '../lib/i18n';
import { finishMorph } from '../morph/engine';
import { A } from '../site/link';
import { ModeSwitch, ThemeSwitch, useNavMode } from '../site/ui';
import type { NavLink, SharedProps } from '../types';

const ICONS: Record<string, LucideIcon> = {
    home: Home, about: User, projects: FolderKanban, experience: Briefcase, education: GraduationCap, research: FlaskConical,
    certifications: Award, achievements: Trophy, contact: Mail, page: FileText, external: ExternalLink,
};

/**
 * One layout for every public page. It stays mounted between pages, and nothing in it is rendered
 * differently per navigation mode: the mode is a single attribute that only CSS reads.
 */
export default function PublicLayout({ children }: { children: ReactNode }) {
    const page = usePage<SharedProps>();
    const { site, meta, untranslated } = page.props;
    const { t } = useI18n();
    const { mode, toggle } = useNavMode();
    const [open, setOpen] = useState(false);
    const current = page.url.split(/[?#]/)[0];
    const within = (url: string) => (url === site.home ? current === url : current === url || current.startsWith(`${url}/`));
    const all: NavLink[] = site.nav.flatMap((item) => [item, ...item.children]);
    const here = all.filter((item) => !item.external && within(item.url)).at(-1);

    useEffect(() => router.on('start', () => { finishMorph(); setOpen(false); }), []);
    useEffect(() => { document.documentElement.lang = site.locale; }, [site.locale]);
    useEffect(() => {
        const key = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
        addEventListener('keydown', key);
        return () => removeEventListener('keydown', key);
    }, []);
    // On phones the section strip scrolls sideways; keep the current one visible.
    useEffect(() => {
        const strip = document.querySelector<HTMLElement>('.nav > nav');
        const link = strip?.querySelector<HTMLElement>('[aria-current]');
        if (!strip || !link) return;
        strip.scrollLeft += link.getBoundingClientRect().left - strip.getBoundingClientRect().left - (strip.clientWidth - link.offsetWidth) / 2;
    }, [current]);

    const title = !meta?.title || current === site.home ? site.name : `${meta.title} — ${site.name}`;
    const origin = site.origin.replace(/\/$/, '');

    // Filters are written into the address after the page was served, so read it again on the way out.
    const otherLanguage = (event: React.MouseEvent) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        router.visit(site.alternate!.split('?')[0] + location.search);
    };

    const item = (link: NavLink) => {
        const Icon = ICONS[link.key] ?? FileText;
        const on = !link.external && here?.url === link.url;
        return (
            <A href={link.url} aria-current={on ? 'page' : undefined} data-flip="move">
                {/* Slides between items when the page changes, not when the mode does. */}
                {on ? <motion.span className="nav-active" layoutId="nav-active" layoutDependency={current} transition={{ type: 'spring', stiffness: 420, damping: 36 }} /> : null}
                <span className="nav-icon" aria-hidden><Icon size={17} /></span>
                <span className="nav-label">{link.label}</span>
            </A>
        );
    };

    return (
        <div className="a">
            <Head title={title}>
                <meta head-key="description" name="description" content={meta?.description ?? ''} />
                <meta head-key="og:title" property="og:title" content={title} />
                <meta head-key="og:description" property="og:description" content={meta?.description ?? ''} />
                <meta head-key="og:type" property="og:type" content="website" />
                <meta head-key="og:url" property="og:url" content={origin + current} />
                {meta?.image ? <meta head-key="og:image" property="og:image" content={origin + meta.image} /> : null}
                <link head-key="canonical" rel="canonical" href={origin + current} />
                {site.alternate ? <link head-key="alternate" rel="alternate" hrefLang={site.locale === 'fr' ? 'en' : 'fr'} href={origin + site.alternate} /> : null}
                {site.preview ? <meta head-key="robots" name="robots" content="noindex" /> : null}
            </Head>

            <a className="skip" href="#content">{t('skip')}</a>

            <header className="nav" data-open={open}>
                <span className="nav-surface" data-flip="fold" aria-hidden />
                <A className="nav-brand" href={site.home} data-flip="move">
                    <span className="nav-mark" aria-hidden>{site.mark}</span>
                    <span className="nav-name">{site.person}</span>
                </A>
                <span className="nav-here" data-flip="move" aria-hidden>{here?.label ?? t('menu')}</span>
                <nav aria-label={t('mainNav')}>
                    <ul>
                        {site.nav.map((link) => (
                            <li key={link.url} data-group data-children={link.children.length ? true : undefined}>
                                {item(link)}
                                {link.children.length ? <ul className="nav-sub">{link.children.map((child) => <li key={child.url}>{item(child)}</li>)}</ul> : null}
                            </li>
                        ))}
                    </ul>
                </nav>
                <div className="nav-tools">
                    {site.alternate ? (
                        <a className="ctl lang" data-track="language" href={site.alternate} onClick={otherLanguage} hrefLang={site.locale === 'fr' ? 'en' : 'fr'} aria-label={`${t('otherLanguageShort')} ${t('otherLanguage')}`} data-flip="move">
                            {t('otherLanguageShort')}
                        </a>
                    ) : null}
                    <ThemeSwitch scope="site" />
                    <ModeSwitch mode={mode} toggle={toggle} />
                    <button type="button" className="ctl dock-toggle" data-track="menu" aria-expanded={open} aria-label={open ? t('closeMenu') : t('openMenu')} onClick={() => setOpen(!open)} data-flip="move">
                        {open ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
                    </button>
                </div>
            </header>

            <div className="shell">
                <main id="content" tabIndex={-1}>
                    {site.preview ? <p className="a-notice preview-note" role="status">{t('preview')}</p> : null}
                    {untranslated ? <p className="a-notice wrap" role="note">{t('untranslated')}</p> : null}
                    <AnimatePresence mode="popLayout" initial={false}>
                        <motion.div
                            key={current} className="page"
                            initial={{ opacity: 0, clipPath: 'inset(12% 0 0 0)' }}
                            animate={{ opacity: 1, clipPath: 'inset(0% 0 0 0)', transitionEnd: { clipPath: 'none' } }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        >
                            {children}
                        </motion.div>
                    </AnimatePresence>
                </main>
                <footer className="a-foot" data-anchor>
                    <p className="a-foot-name" data-flip="move">{site.person}</p>
                    <ul>
                        {site.footer.map((link) => <li key={link.url} data-flip="move"><A href={link.url}>{link.label}</A></li>)}
                        {site.socials.map((link) => <li key={link.url} data-flip="move"><a href={link.url} target="_blank" rel="noreferrer me">{link.label} ↗</a></li>)}
                        {site.email ? <li data-flip="move"><a href={`mailto:${site.email}`}>{site.email}</a></li> : null}
                    </ul>
                    <p data-flip="move">{[site.location, site.copyright].filter(Boolean).join(' · ')}</p>
                    <ConsentSettings />
                </footer>
            </div>
            {site.preview ? null : <VisitorAnalytics noticeUrl={site.privacyUrl ?? undefined} />}
        </div>
    );
}
