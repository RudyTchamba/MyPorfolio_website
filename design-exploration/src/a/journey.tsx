import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ArrowUpRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { education, experience, periodOf, type Job } from '../shared/content';
import { span, WORK_AXIS, yearsOf } from '../shared/dates';
import { useResearch } from '../shared/research';
import { Words } from '../shared/ui';
import { ToolTags } from '../shared/tools';
import './journey.css';

const go = (path = '') => `#/a${path}`;

/** The two halves of the journey, always named side by side so neither can be missed. */
function JourneySwitch({ current }: { current: 'experience' | 'education' }) {
    return (
        <nav className="ax-switch wrap" aria-label="Experience or education">
            {([['experience', 'Professional experience', `${experience.length} internships`], ['education', 'Education', `${education.length} programmes`]] as const).map(([key, label, count]) => (
                <a key={key} href={go(`/${key}`)} aria-current={current === key ? 'page' : undefined} data-flip="move">
                    <strong>{label}</strong><span>{count}</span>
                    {current === key ? <motion.i layoutId="ax-mark" layoutDependency={current} /> : null}
                </a>
            ))}
        </nav>
    );
}

export function Experience() {
    const [open, setOpen] = useState<string | null>(experience[0].id);
    const show = (id: string) => {
        setOpen(id);
        document.getElementById(`job-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    return (
        <>
            <JourneySwitch current="experience" />
            <header className="ax-head wrap" data-anchor>
                <h1><Words text="Where I have worked." /></h1>
                <p data-flip="move">Internships in software development and data. What I did at each is listed as it was, including when it was part of a team’s work.</p>
            </header>

            {/* The overlap between internships is only visible on a shared axis. */}
            <div className="ax-strip wrap" data-anchor>
                <div className="ax-years" aria-hidden>{yearsOf(WORK_AXIS).map((y) => <span key={y} data-flip="move">{y}</span>)}</div>
                <ul>
                    {experience.map((job, i) => (
                        <li key={job.id}>
                            <motion.button type="button" style={span(job.start, job.end)} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.1 * i, duration: 0.7, ease: [0.22, 1, 0.36, 1] }} aria-pressed={open === job.id} onClick={() => show(job.id)} aria-label={`${job.org}, ${periodOf(job)}`} />
                            <span style={{ left: span(job.start, job.end).left }} data-flip="move">{job.org}</span>
                        </li>
                    ))}
                </ul>
            </div>

            <ol className="ax-jobs wrap">
                {experience.map((job) => <JobRow key={job.id} job={job} open={open === job.id} toggle={() => setOpen(open === job.id ? null : job.id)} />)}
            </ol>
        </>
    );
}

function JobRow({ job, open, toggle }: { job: Job; open: boolean; toggle: () => void }) {
    return (
        <li id={`job-${job.id}`} data-open={open} data-group data-anchor>
            <div className="ax-when">
                <p data-flip="move">{periodOf(job)}</p>
                <em data-flip="move">Completed</em>
                <span className="ax-mini" aria-hidden><i style={span(job.start, job.end)} /></span>
            </div>
            <div className="ax-body">
                <h2><Words text={job.org} /></h2>
                <p className="ax-role" data-flip="move">{job.role} · {job.place}</p>
                <p className="ax-short" data-flip="move">{job.short}</p>
                <button type="button" className="ax-more" aria-expanded={open} onClick={toggle} data-flip="move"><Plus size={17} aria-hidden />{open ? 'Close' : 'What I did'}</button>
                <AnimatePresence initial={false}>
                    {open ? (
                        <motion.div className="ax-detail" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
                            <ul className="a-points">{job.points.map((t) => <li key={t}>{t}</li>)}</ul>
                            {job.tools.length ? <div className="ax-tools"><ToolTags names={job.tools} /></div> : null}
                            {job.related.map((r) => <a key={r.path} className="btn-text" href={go(r.path)}>{r.label} <ArrowRight size={15} aria-hidden /></a>)}
                        </motion.div>
                    ) : null}
                </AnimatePresence>
            </div>
        </li>
    );
}

export function Education() {
    const { entries } = useResearch();
    return (
        <div className="ax-edu">
            <span className="ax-edu-ground" data-flip="box" aria-hidden />
            <JourneySwitch current="education" />
            <header className="ax-head wrap" data-anchor>
                <h1><Words text="What I have studied." /></h1>
                <p data-flip="move">Degrees and academic programmes only. Courses and certificates have their own page.</p>
            </header>
            <ol className="ax-steps wrap">
                {education.map((d, i) => {
                    const research = entries.find((r) => r.slug === d.research);
                    return (
                        <motion.li key={d.id} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 * i, duration: 0.6, ease: [0.22, 1, 0.36, 1] }} data-ongoing={d.ongoing} data-group data-anchor>
                            <p className="ax-year" data-flip="move">{d.end}</p>
                            <p className="ax-state" data-flip="move">{d.ongoing ? 'Ongoing' : 'Completed'} · {periodOf(d)}</p>
                            <h2><Words text={d.degree} /></h2>
                            {d.field ? <p className="ax-field" data-flip="move">{d.field}</p> : null}
                            <p data-flip="move">{d.institution}</p>
                            {research ? <a className="btn-line" href={go(`/research/${research.slug}`)} data-flip="move">Research project <ArrowRight size={15} aria-hidden /></a> : null}
                        </motion.li>
                    );
                })}
            </ol>
            <p className="ax-foot wrap" data-flip="move"><a className="btn-text" href={go('/certifications')}>Certifications <ArrowUpRight size={15} aria-hidden /></a></p>
        </div>
    );
}

/** Home and About: the same separation, in brief. */
export function PathPair() {
    return (
        <section className="ax-pair wrap">
            <div data-anchor>
                <header><h2><Words text="Experience" /></h2><a className="btn-text" href={go('/experience')} data-flip="move">All internships <ArrowRight size={15} aria-hidden /></a></header>
                <ul>
                    {experience.map((job) => (
                        <li key={job.id} data-group><strong data-flip="move">{job.org}</strong><span data-flip="move">{job.role}</span><small data-flip="move">{periodOf(job)}</small></li>
                    ))}
                </ul>
            </div>
            <div className="ax-pair-edu" data-anchor>
                <span className="ax-pair-ground" data-flip="box" aria-hidden />
                <header><h2><Words text="Education" /></h2><a className="btn-text" href={go('/education')} data-flip="move">All studies <ArrowRight size={15} aria-hidden /></a></header>
                <ul>
                    {education.map((d) => (
                        <li key={d.id} data-group><strong data-flip="move">{d.degree}</strong><span data-flip="move">{d.institution}</span><small data-flip="move">{periodOf(d)}{d.ongoing ? ' · Ongoing' : ''}</small></li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
