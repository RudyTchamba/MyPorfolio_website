/* Experience and Education: two pages with their own compositions, always named side by side. */
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ArrowUpRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { useI18n } from '../lib/i18n';
import type { Degree, Job, PathData } from '../types';
import { axisOf, span, yearsOf, type Axis } from './dates';
import { A, Prose } from './link';
import { ToolTags } from './tools';
import { Words } from './ui';

export function JourneySwitch({ current, jobs, degrees, otherUrl }: { current: 'experience' | 'education'; jobs: number; degrees: number; otherUrl: string | null }) {
    const { t, locale } = useI18n();
    if (!otherUrl) return null;
    const prefix = locale === 'fr' ? '/fr' : '';
    const tabs = [
        ['experience', t('professionalExperience'), `${jobs} ${t(jobs === 1 ? 'position' : 'positions')}`],
        ['education', t('education'), `${degrees} ${t(degrees === 1 ? 'programme' : 'programmes')}`],
    ] as const;
    return (
        <nav className="ax-switch wrap" aria-label={t('journeyNav')}>
            {tabs.map(([key, label, count]) => (
                <A key={key} href={`${prefix}/${key}`} aria-current={current === key ? 'page' : undefined} data-flip="move">
                    <strong>{label}</strong><span>{count}</span>
                    {current === key ? <motion.i layoutId="ax-mark" layoutDependency={current} /> : null}
                </A>
            ))}
        </nav>
    );
}

/** The overlap between positions is only visible on a shared axis. */
export function Jobs({ jobs }: { jobs: Job[] }) {
    const [open, setOpen] = useState<number | null>(jobs[0]?.id ?? null);
    if (!jobs.length) return null;
    const axis = axisOf(jobs.map((j) => ({ start: j.start, end: j.current ? null : (j.end ?? j.start) })));
    const bar = (job: Job) => span({ start: job.start, end: job.current ? null : (job.end ?? job.start) }, axis);
    const show = (id: number) => {
        setOpen(id);
        document.getElementById(`job-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    return (
        <>
            <div className="ax-strip wrap" data-anchor style={{ '--years': axis.years } as React.CSSProperties}>
                <div className="ax-years" aria-hidden>{yearsOf(axis).map((y) => <span key={y} data-flip="move">{y}</span>)}</div>
                <ul>
                    {jobs.map((job, i) => (
                        <li key={job.id}>
                            <motion.button type="button" style={bar(job)} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.1 * i, duration: 0.7, ease: [0.22, 1, 0.36, 1] }} aria-pressed={open === job.id} onClick={() => show(job.id)} aria-label={`${job.org}, ${job.period}`} />
                            <span style={{ left: bar(job).left }} data-flip="move">{job.org}</span>
                        </li>
                    ))}
                </ul>
            </div>
            <ol className="ax-jobs wrap">
                {jobs.map((job) => <JobRow key={job.id} job={job} axis={axis} open={open === job.id} toggle={() => setOpen(open === job.id ? null : job.id)} />)}
            </ol>
        </>
    );
}

function JobRow({ job, axis, open, toggle }: { job: Job; axis: Axis; open: boolean; toggle: () => void }) {
    const { t } = useI18n();
    const more = job.points.length || job.html || job.tools.length || job.images.length || job.related.length || job.link;
    return (
        <li id={`job-${job.id}`} data-open={open} data-group data-anchor>
            <div className="ax-when">
                <p data-flip="move">{job.period}</p>
                <em data-flip="move">{job.current ? t('ongoing') : t('completed')}</em>
                <span className="ax-mini" aria-hidden><i style={span({ start: job.start, end: job.current ? null : (job.end ?? job.start) }, axis)} /></span>
            </div>
            <div className="ax-body">
                <h2><Words text={job.org} /></h2>
                <p className="ax-role" data-flip="move">{[job.role, job.place].filter(Boolean).join(' · ')}</p>
                {job.summary ? <p className="ax-short" data-flip="move">{job.summary}</p> : null}
                {more ? <button type="button" className="ax-more" aria-expanded={open} onClick={toggle} data-flip="move"><Plus size={17} aria-hidden />{open ? t('close') : t('whatIDid')}</button> : null}
                <AnimatePresence initial={false}>
                    {open && more ? (
                        <motion.div className="ax-detail" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
                            {job.points.length ? <ul className="a-points">{job.points.map((point) => <li key={point}>{point}</li>)}</ul> : null}
                            {job.html ? <Prose html={job.html} /> : null}
                            {job.images.length ? <div className="ax-images">{job.images.map((image) => <img key={image.src} src={image.src} srcSet={image.srcset} sizes="320px" alt={image.alt} loading="lazy" />)}</div> : null}
                            {job.tools.length ? <div className="ax-tools"><ToolTags tools={job.tools} /></div> : null}
                            {job.related.map((r) => <A key={r.url} className="btn-text" href={r.url}>{r.label} <ArrowRight size={15} aria-hidden /></A>)}
                            {job.link ? <A className="btn-text" href={job.link}>{t('website')} <ArrowUpRight size={15} aria-hidden /></A> : null}
                        </motion.div>
                    ) : null}
                </AnimatePresence>
            </div>
        </li>
    );
}

export function Degrees({ degrees }: { degrees: Degree[] }) {
    const { t } = useI18n();
    return (
        <ol className="ax-steps wrap">
            {degrees.map((d, i) => (
                <motion.li key={d.id} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 * i, duration: 0.6, ease: [0.22, 1, 0.36, 1] }} data-ongoing={d.ongoing} data-group data-anchor>
                    {/* The year a programme ended, or the one an ongoing programme began. */}
                    <p className="ax-year" data-flip="move">{(d.end ?? d.start ?? '').slice(0, 4)}</p>
                    <p className="ax-state" data-flip="move">{d.ongoing ? t('ongoing') : t('completed')} · {d.period}</p>
                    <h2><Words text={d.degree} /></h2>
                    {d.field ? <p className="ax-field" data-flip="move">{d.field}</p> : null}
                    <p data-flip="move">{[d.institution, d.location].filter(Boolean).join(', ')}</p>
                    {d.html ? <Prose html={d.html} /> : null}
                    {d.researchUrl ? <A className="btn-line" href={d.researchUrl} data-flip="move">{t('researchProject')} <ArrowRight size={15} aria-hidden /></A> : null}
                </motion.li>
            ))}
        </ol>
    );
}

/** Home and About: the same separation, in brief. */
export function PathPair({ path }: { path: PathData }) {
    const { t } = useI18n();
    const { experience, education } = path;
    if (!experience.items.length && !education.items.length) return null;
    return (
        <section className="ax-pair wrap">
            {experience.items.length ? (
                <div data-anchor>
                    <header><h2><Words text={t('experience')} /></h2>{experience.url ? <A className="btn-text" href={experience.url} data-flip="move">{t('allExperience')} <ArrowRight size={15} aria-hidden /></A> : null}</header>
                    <ul>
                        {experience.items.map((job) => (
                            <li key={job.id} data-group><strong data-flip="move">{job.org}</strong><span data-flip="move">{job.role}</span><small data-flip="move">{job.period}</small></li>
                        ))}
                    </ul>
                </div>
            ) : null}
            {education.items.length ? (
                <div className="ax-pair-edu" data-anchor>
                    <span className="ax-pair-ground" data-flip="box" aria-hidden />
                    <header><h2><Words text={t('education')} /></h2>{education.url ? <A className="btn-text" href={education.url} data-flip="move">{t('allStudies')} <ArrowRight size={15} aria-hidden /></A> : null}</header>
                    <ul>
                        {education.items.map((d) => (
                            <li key={d.id} data-group><strong data-flip="move">{d.degree}</strong><span data-flip="move">{d.institution}</span><small data-flip="move">{d.period}{d.ongoing ? ` · ${t('ongoing')}` : ''}</small></li>
                        ))}
                    </ul>
                </div>
            ) : null}
        </section>
    );
}
