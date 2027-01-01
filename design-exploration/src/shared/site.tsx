import { AnimatePresence, motion } from 'motion/react';
import { Award, Briefcase, FlaskConical, FolderKanban, GraduationCap, Home, Mail, Menu, Trophy, User, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { navFor, person } from './content';
import { finishMorph } from './morph';
import { ModeSwitch, ThemeSwitch, type NavMode } from './ui';

const ICONS = { home: Home, about: User, projects: FolderKanban, experience: Briefcase, education: GraduationCap, research: FlaskConical, certifications: Award, achievements: Trophy, contact: Mail };

/**
 * The site navigation, identical markup in both modes and in all three directions. Each direction
 * arranges it in CSS, so switching modes moves these very elements.
 */
export function SiteNav({ base, section, mode, toggle, extra }: { base: string; section: string; mode: NavMode; toggle: () => void; extra?: ReactNode }) {
    const [open, setOpen] = useState(false);
    const navItems = navFor(base);
    useEffect(() => setOpen(false), [section]);
    useEffect(() => {
        const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
        addEventListener('keydown', key);
        return () => removeEventListener('keydown', key);
    }, []);
    // On phones the section strip scrolls sideways; keep the current one visible.
    useEffect(() => {
        const strip = document.querySelector<HTMLElement>('.nav nav');
        const link = strip?.querySelector<HTMLElement>('[aria-current]');
        if (!strip || !link) return;
        strip.scrollLeft += link.getBoundingClientRect().left - strip.getBoundingClientRect().left - (strip.clientWidth - link.offsetWidth) / 2;
    }, [section]);

    return (
        <header className="nav" data-open={open}>
            <span className="nav-surface" data-flip="fold" aria-hidden />
            <a className="nav-brand" href={`#/${base}`} data-flip="move">
                <span className="nav-mark" aria-hidden>RT</span>
                <span className="nav-name">{person.name}</span>
            </a>
            {extra}
            <span className="nav-here" data-flip="move" aria-hidden>{navItems.find((s) => s.key === section)?.label}</span>
            <nav aria-label="Main">
                <ul>
                    {navItems.map((item) => {
                        const Icon = ICONS[item.key as keyof typeof ICONS];
                        const current = item.key === section;
                        return (
                            <li key={item.key} data-group>
                                <a href={`#/${base}${item.key === 'home' ? '' : `/${item.key}`}`} aria-current={current ? 'page' : undefined} data-flip="move">
                                    {/* Slides between items when the page changes, not when the mode does. */}
                                    {current ? <motion.span className="nav-active" layoutId="nav-active" layoutDependency={section} transition={{ type: 'spring', stiffness: 420, damping: 36 }} /> : null}
                                    <span className="nav-icon" aria-hidden><Icon size={17} /></span>
                                    <span className="nav-label">{item.label}</span>
                                </a>
                            </li>
                        );
                    })}
                </ul>
            </nav>
            <div className="nav-tools">
                <a className="ctl lang" href={`#/${base}${section === 'home' ? '' : `/${section}`}`} title="French version: shown as it will work, not translated in the prototype" data-flip="move">FR</a>
                <ThemeSwitch scope="site" />
                <ModeSwitch mode={mode} toggle={toggle} />
                <button type="button" className="ctl dock-toggle" aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)} data-flip="move">
                    {open ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
                </button>
            </div>
        </header>
    );
}

/** Cross-page transition. Each direction passes its own way of leaving and arriving. */
export function PageSwap({ id, variants, children }: { id: string; variants: { initial: object; animate: object; exit: object }; children: ReactNode }) {
    useEffect(() => {
        finishMorph();
        scrollTo({ top: 0, behavior: 'instant' });
    }, [id]);
    return (
        <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={id} className="page" initial={variants.initial as never} animate={variants.animate as never} exit={variants.exit as never} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
                {children}
            </motion.div>
        </AnimatePresence>
    );
}
