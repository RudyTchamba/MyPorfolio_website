/* Interactions: what visitors do, what they finish, and what nothing records yet. */
import { motion } from 'motion/react';
import { useState, type CSSProperties } from 'react';
import { CATEGORIES, eventDef, EVENTS, type CategoryKey } from '../analytics/events';
import { num, ratio } from '../analytics/format';
import type { Report } from '../analytics/types';
import { LineChart } from '../charts/LineChart';
import { PairColumns } from '../charts/marks';
import { categoryGroups } from './figures';
import { ContactPath } from './panels';
import { AnalyticsFrame, Delta, metricView, Panel, seriesTable, values } from './parts';

export function InteractionsPage({ site }: { site: 'a' | 'c' }) {
    const [category, setCategory] = useState<CategoryKey | 'all'>('all');
    return (
        <AnalyticsFrame site={site} title="Interactions" sub="What visitors do: what they open, follow and finish">
            {(report, compare) => <Body site={site} report={report} compare={compare} category={category} setCategory={setCategory} />}
        </AnalyticsFrame>
    );
}

function Body({ site, report, compare, category, setCategory }: { site: 'a' | 'c'; report: Report; compare: boolean; category: CategoryKey | 'all'; setCategory: (c: CategoryKey | 'all') => void }) {
    const { totals, events } = report;
    const count = (ids: string[], field: 'count' | 'previous' = 'count') => events.filter((e) => ids.includes(e.id)).reduce((a, e) => a + (e[field] ?? 0), 0);
    const groups = categoryGroups(report);
    const rows = events.filter((e) => category === 'all' || eventDef(e.id)!.category === category).sort((a, b) => b.count - a.count);
    const max = Math.max(1, ...events.map((e) => e.count));
    // Filling in the form is not a control one could move or remove, so it is left out.
    const rare = events.filter((e) => !['contact-start', 'contact-sent'].includes(e.id)).sort((a, b) => a.count - b.count).slice(0, 5);
    const rate = metricView('contactRate', report, compare);
    const figures = [
        { label: 'Forms accepted', ids: ['contact-sent'], help: 'Messages the server took in: the only completed action.' },
        { label: 'GitHub and LinkedIn clicks', ids: ['github', 'linkedin'], help: 'Visits leaving for your profiles.' },
        { label: 'Project link clicks', ids: ['source', 'hackathon'], help: 'Source code and event pages outside the site.' },
    ];
    const missing = EVENTS.filter((e) => e.missing && (!e.only || e.only === site));
    const used = (Object.keys(CATEGORIES) as CategoryKey[]).filter((k) => events.some((e) => eventDef(e.id)!.category === k));
    return (
        <div className="dash-stack-v">
            <dl className="dash-metrics dash-metrics-row">
                <div>
                    <dt>{rate.m.label}</dt>
                    <dd>{rate.value}</dd>
                    <dd className="dash-change">{rate.delta}{rate.was ? <span>{rate.was}</span> : null}</dd>
                    <dd className="dash-help">{rate.m.help}{rate.context ? <b>{rate.context}</b> : null}</dd>
                </div>
                {figures.map((f) => (
                    <div key={f.label}>
                        <dt>{f.label}</dt>
                        <dd>{num(count(f.ids))}</dd>
                        <dd className="dash-change"><Delta now={count(f.ids)} before={compare ? count(f.ids, 'previous') : null} compare={compare} />{compare ? <span>was {num(count(f.ids, 'previous'))}</span> : null}</dd>
                        <dd className="dash-help">{f.help}</dd>
                    </div>
                ))}
            </dl>
            <div className="dash-grid">
                <Panel className="dash-span-7" title="Interactions over time" note={`${num(totals.interactions)} clicks in all, ${ratio(totals.interactions, totals.sessions).toFixed(1)} per session`} table={seriesTable(report, 'interactions', compare)}>
                    <LineChart partial={report.partial} name="Interactions" labels={report.series.map((p) => p.label)} values={values(report.series, 'interactions')} previous={compare ? values(report.previousSeries, 'interactions') : null} format={num} />
                </Panel>
                <Panel className="dash-span-5" title="By kind" note={compare ? 'This period beside the one before' : 'This period'} table={{ head: ['Kind', 'This period', ...(compare ? ['Period before'] : [])], rows: groups.map((g) => [CATEGORIES[g.key], num(g.now), ...(compare ? [num(g.before)] : [])]) }}>
                    <PairColumns groups={groups.filter((g) => g.now || g.before)} compare={compare} unit="clicks" />
                </Panel>
                <Panel className="dash-span-8" title="Element by element" note={`${rows.length} elements. A click shows an intention; “completed” means the server confirmed it.`}>
                    <div className="adm-toolbar">
                        <div className="adm-seg dash-wrap" role="group" aria-label="Kind of interaction">
                            <button type="button" aria-pressed={category === 'all'} onClick={() => setCategory('all')}>All</button>
                            {used.map((k) => <button key={k} type="button" aria-pressed={category === k} onClick={() => setCategory(k)}>{CATEGORIES[k]}</button>)}
                        </div>
                    </div>
                    <ul className="dash-events">
                        {rows.map((e) => {
                            const def = eventDef(e.id)!;
                            return (
                                <motion.li key={e.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                                    <span className="dash-event-name"><strong>{def.label}</strong><small>{CATEGORIES[def.category]}{def.kind === 'completed' ? ' · completed' : ''}</small></span>
                                    <span className="viz-track" aria-hidden><i style={{ '--w': e.count / max } as CSSProperties} /></span>
                                    <span className="dash-event-value"><strong>{num(e.count)}</strong><small>{(ratio(e.count, totals.sessions) * 100).toFixed(1)} per 100 sessions</small></span>
                                    <Delta now={e.count} before={e.previous} compare={compare} />
                                </motion.li>
                            );
                        })}
                    </ul>
                </Panel>
                <div className="dash-column dash-span-4 dash-mid-full">
                    <ContactPath className="" report={report} compare={compare} />
                    <Panel className="" title="Rarely used" note="The five least clicked. Worth moving, rewording or removing?">
                        <ul className="dash-quiet">
                            {rare.map((e) => <motion.li key={e.id} layout="position"><span><strong>{eventDef(e.id)!.label}</strong><small>{CATEGORIES[eventDef(e.id)!.category]}</small></span><span>{num(e.count)}</span></motion.li>)}
                        </ul>
                    </Panel>
                    <Panel className="" title="Not measured yet" note="Nothing on these pages can trigger them. No figure is shown rather than a zero.">
                        <ul className="dash-quiet">
                            {missing.map((e) => <li key={e.id}><span><strong>{e.label}</strong><small>{e.missing}</small></span><span aria-label="not measured">—</span></li>)}
                        </ul>
                    </Panel>
                </div>
            </div>
        </div>
    );
}
