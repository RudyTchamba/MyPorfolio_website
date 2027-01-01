import { usePage } from '@inertiajs/react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react';
import { ArrowUpRight, Search } from 'lucide-react';
import { useState } from 'react';
import { useI18n } from '../../lib/i18n';
import { LivingCover } from '../../site/covers';
import { A } from '../../site/link';
import { CallToAction, PageTitle } from '../../site/parts';
import { Words } from '../../site/ui';
import type { Closing, Heading, Pillar, PillarInfo, Project } from '../../types';

type Props = Heading & { projects: Project[]; pillars: PillarInfo[]; cta: Closing };

// The filters are kept in the address, so a filtered list can be shared and survives the back button.
const fromAddress = (url: string): { filter: 'all' | Pillar; query: string } => {
    const params = new URLSearchParams(url.split('?')[1] ?? '');
    const filter = params.get('kind');
    return { filter: filter === 'software' || filter === 'data' || filter === 'research' ? filter : 'all', query: params.get('q') ?? '' };
};

export default function Projects({ heading, intro, projects, pillars, cta }: Props) {
    const { t } = useI18n();
    const address = usePage().url;
    const [{ filter, query }, set] = useState(() => fromAddress(address));
    const [hover, setHover] = useState<Project | null>(null);
    const x = useSpring(useMotionValue(0), { stiffness: 260, damping: 28 });
    const y = useSpring(useMotionValue(0), { stiffness: 260, damping: 28 });
    const needle = query.trim().toLowerCase();
    const shown = projects.filter((p) => (filter === 'all' || p.pillars.includes(filter)) && `${p.title} ${p.summary} ${p.typeLabel} ${p.tools.map((tool) => tool.name).join(' ')}`.toLowerCase().includes(needle));
    // Only the kinds of work that have something to show.
    const kinds = pillars.filter((p) => projects.some((project) => project.pillars.includes(p.key)));

    const update = (next: { filter?: 'all' | Pillar; query?: string }) => {
        const state = { filter, query, ...next };
        set(state);
        const url = new URL(location.href);
        if (state.filter === 'all') url.searchParams.delete('kind'); else url.searchParams.set('kind', state.filter);
        if (state.query) url.searchParams.set('q', state.query); else url.searchParams.delete('q');
        history.replaceState(history.state, '', url);
    };

    return (
        <>
            <PageTitle title={heading} intro={intro} />
            <div className="a-filters wrap" data-anchor>
                <div role="group" aria-label={t('filterByKind')}>
                    {(['all', ...kinds.map((p) => p.key)] as const).map((f) => (
                        <button key={f} type="button" aria-pressed={filter === f} onClick={() => update({ filter: f })} data-flip="move">
                            {filter === f ? <motion.i layoutId="a-filter" layoutDependency={filter} /> : null}
                            <span>{f === 'all' ? t('everything') : kinds.find((p) => p.key === f)!.short}</span>
                        </button>
                    ))}
                </div>
                <label className="a-search" data-flip="move"><Search size={16} aria-hidden /><span className="sr">{t('searchProjects')}</span><input type="search" value={query} onChange={(e) => update({ query: e.target.value })} placeholder={t('search')} /></label>
            </div>
            <p className="sr" role="status">{shown.length} {t('results')}</p>
            <ul className="a-index wrap" onPointerMove={(e) => { x.set(e.clientX + 28); y.set(e.clientY - 90); }} onPointerLeave={() => setHover(null)}>
                <AnimatePresence mode="popLayout" initial={false}>
                    {shown.map((p) => (
                        <motion.li key={p.slug} layout="position" layoutDependency={filter + query} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(p)} data-group>
                            <A href={p.url} data-anchor data-track="project-open">
                                <h2><Words text={p.title} /></h2>
                                <span className="a-meta" data-flip="move">{[p.typeLabel, p.period].filter(Boolean).join(' · ')}</span>
                                <span className="a-arrow" data-flip="move"><ArrowUpRight size={28} aria-hidden /></span>
                            </A>
                        </motion.li>
                    ))}
                </AnimatePresence>
            </ul>
            {shown.length === 0 ? (
                <p className="a-empty wrap">
                    {projects.length ? <>{t('noResults')} <button type="button" onClick={() => update({ filter: 'all', query: '' })}>{t('showEverything')}</button></> : t('nothingYet')}
                </p>
            ) : null}
            <AnimatePresence>
                {hover ? (
                    <motion.div className="a-peek" style={{ x, y }} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }} aria-hidden>
                        <LivingCover project={hover} sizes="300px" />
                        <p>{hover.summary}</p>
                    </motion.div>
                ) : null}
            </AnimatePresence>
            <CallToAction cta={cta} />
        </>
    );
}
