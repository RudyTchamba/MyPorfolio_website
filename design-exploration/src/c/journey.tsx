import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { education, experience, periodOf } from '../shared/content';
import { span, WORK_AXIS, yearsOf } from '../shared/dates';
import { useResearch } from '../shared/research';
import { ToolTags } from '../shared/tools';
import './journey.css';

const go = (path = '') => `#/c${path}`;
type Tab = 'experience' | 'education';

/** Internships against a shared month axis, in the manner of the index: rows that open. */
export function Chart({ compact = false }: { compact?: boolean }) {
    const [open, setOpen] = useState<string | null>(null);
    return (
        <div className="cj-chart" data-compact={compact}>
            <div className="cj-chart-head" aria-hidden>
                <span data-flip="move">Organisation</span>
                <div>{yearsOf(WORK_AXIS).map((y) => <span key={y} data-flip="move">{y}</span>)}</div>
            </div>
            <ul>
                {experience.map((job, i) => {
                    const row = (
                        <>
                            <span className="cj-what" data-flip="move">
                                {compact ? null : <Plus size={16} aria-hidden />}
                                <span><b>{job.org}</b><small>{job.role}</small></span>
                            </span>
                            <span className="cj-when">
                                <span className="cj-track" aria-hidden><motion.i style={span(job.start, job.end)} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.1 * i, duration: 0.6 }} /></span>
                                <small data-flip="move">{periodOf(job)}</small>
                            </span>
                        </>
                    );
                    return (
                        <li key={job.id} data-open={open === job.id} data-group data-anchor>
                            {compact ? <div className="cj-row">{row}</div> : <button type="button" className="cj-row" aria-expanded={open === job.id} onClick={() => setOpen(open === job.id ? null : job.id)}>{row}</button>}
                            <AnimatePresence initial={false}>
                                {open === job.id ? (
                                    <motion.div className="cj-more" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}>
                                        <div>
                                            <p className="cj-meta">{job.place} · Internship · Completed</p>
                                            <ul>{job.points.map((t) => <li key={t}>{t}</li>)}</ul>
                                            {job.tools.length ? <div className="cj-tools"><ToolTags names={job.tools} /></div> : null}
                                            {job.related.map((r) => <a key={r.path} className="c-go" href={go(r.path)}>{r.label} <ArrowRight size={15} aria-hidden /></a>)}
                                        </div>
                                    </motion.div>
                                ) : null}
                            </AnimatePresence>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

/** Education reads as a transcript: a separate sheet, with the state of each programme first. */
export function Transcript() {
    const { entries } = useResearch();
    return (
        <ol className="cj-sheet">
            {education.map((d) => {
                const research = entries.find((r) => r.slug === d.research);
                return (
                    <li key={d.id} data-ongoing={d.ongoing} data-group data-anchor>
                        <p className="cj-state" data-flip="move"><em>{d.ongoing ? 'Ongoing' : 'Completed'}</em>{periodOf(d)}</p>
                        <h3 data-flip="move">{d.degree}</h3>
                        {d.field ? <p className="cj-field" data-flip="move">{d.field}</p> : null}
                        <p data-flip="move">{d.institution}</p>
                        {research ? <a href={go(`/research/${research.slug}`)} data-flip="move">Research project: {research.short} →</a> : null}
                    </li>
                );
            })}
        </ol>
    );
}

export function Journey({ start }: { start: Tab }) {
    const [tab, setTab] = useState<Tab>(start);
    const columns: [Tab, string, number][] = [['experience', 'Professional experience', experience.length], ['education', 'Education', education.length]];
    return (
        <div className="c-wrap c-section cj" data-tab={tab}>
            <div className="cj-inner">
                <div className="cj-tabs" role="tablist" aria-label="Experience or education">
                    {columns.map(([key, label, count]) => (
                        <button key={key} type="button" role="tab" id={`tab-${key}`} aria-selected={tab === key} aria-controls={`panel-${key}`} onClick={() => setTab(key)} data-flip="move">
                            {tab === key ? <motion.i layoutId="cj-tab" layoutDependency={tab} /> : null}
                            <span>{label}</span><small>{count}</small>
                        </button>
                    ))}
                </div>
                <div className="cj-columns">
                    <section id="panel-experience" role="tabpanel" aria-labelledby="tab-experience">
                        <h2 data-flip="move">Professional experience</h2>
                        <Chart />
                    </section>
                    <section id="panel-education" role="tabpanel" aria-labelledby="tab-education" className="cj-edu">
                        <span className="cj-edu-ground" data-flip="box" aria-hidden />
                        <h2 data-flip="move">Education</h2>
                        <Transcript />
                    </section>
                </div>
            </div>
        </div>
    );
}

/** Home: the two kept apart, each with its own heading. */
export function HomePair() {
    return (
        <section className="c-wrap c-section cj">
            <div className="cj-inner">
                <div className="cj-columns" data-home>
                    <section>
                        <header className="c-head" data-flip="move"><h2>Experience</h2><a className="c-go" href={go('/experience')}>Details <ArrowRight size={15} aria-hidden /></a></header>
                        <Chart compact />
                    </section>
                    <section className="cj-edu">
                        <span className="cj-edu-ground" data-flip="box" aria-hidden />
                        <header className="c-head" data-flip="move"><h2>Education</h2><a className="c-go" href={go('/experience/education')}>Details <ArrowRight size={15} aria-hidden /></a></header>
                        <Transcript />
                    </section>
                </div>
            </div>
        </section>
    );
}
