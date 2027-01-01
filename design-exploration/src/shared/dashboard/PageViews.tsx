/* Page views: every page of the portfolio, sortable, each with its own curve. */
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDown, ArrowUp, ChevronDown, Search } from 'lucide-react';
import { Fragment, useState, type CSSProperties } from 'react';
import { change, duration, num, orDash, percent, ratio } from '../analytics/format';
import { THRESHOLDS } from '../analytics/insights';
import type { PageStat, SectionKey } from '../analytics/types';
import { LineChart } from '../charts/LineChart';
import { RankBars, Spark } from '../charts/marks';
import { AnalyticsFrame, Delta, Panel, settled } from './parts';

type Group = 'all' | 'main' | 'projects' | 'research';
const GROUPS: { key: Group; label: string }[] = [{ key: 'all', label: 'All pages' }, { key: 'main', label: 'Main pages' }, { key: 'projects', label: 'Project pages' }, { key: 'research', label: 'Research pages' }];
type Sort = 'title' | 'views' | 'change' | 'visitors' | 'time';
const COLUMNS: { key: Sort; label: string }[] = [{ key: 'title', label: 'Page' }, { key: 'views', label: 'Views' }, { key: 'change', label: 'Change' }, { key: 'visitors', label: 'Est. visitors' }, { key: 'time', label: 'Visible time' }];
// An unknown value sorts as the smallest, and is still printed as unknown.
const value: Record<Exclude<Sort, 'title'>, (p: PageStat) => number> = { views: (p) => p.views, change: (p) => change(p.views, p.previousViews) ?? -1e9, visitors: (p) => p.visitors ?? -1, time: (p) => p.averageSeconds ?? -1 };
const SECTIONS: Record<SectionKey, string> = { home: 'Home', about: 'About', projects: 'Projects', research: 'Research', experience: 'Experience', education: 'Education', certifications: 'Certifications', achievements: 'Achievements', contact: 'Contact' };

export function PageViewsPage({ site }: { site: 'a' | 'c' }) {
    const [group, setGroup] = useState<Group>('all');
    const [query, setQuery] = useState('');
    const [sort, setSort] = useState<{ by: Sort; down: boolean }>({ by: 'views', down: true });
    const [open, setOpen] = useState<string | null>(null);

    return (
        <AnalyticsFrame site={site} title="Page views" sub="Which pages hold attention, and which are passed by">
            {(report, compare) => {
                const inGroup = report.pages.filter((p) => group === 'all' || (group === 'main' ? !p.detail : p.detail && p.section === group));
                const rows = inGroup
                    .filter((p) => `${p.title} ${p.path}`.toLowerCase().includes(query.toLowerCase()))
                    .sort((a, b) => (sort.by === 'title' ? a.title.localeCompare(b.title) : value[sort.by](a) - value[sort.by](b)) * (sort.down ? -1 : 1));
                const max = Math.max(1, ...report.pages.map((p) => p.views));
                const moves = report.pages.filter((p) => (p.previousViews ?? 0) >= THRESHOLDS.base).map((p) => ({ p, c: change(p.views, p.previousViews)! })).sort((a, b) => b.c - a.c);
                const sections = (Object.keys(SECTIONS) as SectionKey[]).map((key) => ({ key, label: SECTIONS[key], value: report.pages.filter((p) => p.section === key).reduce((a, p) => a + p.views, 0) })).sort((a, b) => b.value - a.value);
                const reads = report.pages.filter((p) => p.views >= THRESHOLDS.base && p.averageSeconds !== null).sort((a, b) => b.averageSeconds! - a.averageSeconds!).slice(0, 5);
                return (
                    <div className="dash-stack-v">
                        <div className="dash-grid">
                            <Panel className="dash-span-12" title="Every page" note={`${rows.length} of ${report.pages.length} shown. Open a row to see its curve.`}>
                                <div className="adm-toolbar">
                                    <div className="adm-seg" role="group" aria-label="Kind of page">{GROUPS.map((g) => <button key={g.key} type="button" aria-pressed={group === g.key} onClick={() => setGroup(g.key)}>{g.label}</button>)}</div>
                                    <label className="adm-search"><Search size={15} aria-hidden /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search pages" aria-label="Search pages" /></label>
                                </div>
                                <table className="dash-pages">
                                    <thead>
                                        <tr>
                                            {COLUMNS.map((c) => (
                                                <th key={c.key} data-col={c.key} aria-sort={sort.by === c.key ? (sort.down ? 'descending' : 'ascending') : undefined}>
                                                    <button type="button" onClick={() => setSort({ by: c.key, down: sort.by === c.key ? !sort.down : c.key !== 'title' })}>
                                                        {c.label}{sort.by === c.key ? sort.down ? <ArrowDown size={12} aria-hidden /> : <ArrowUp size={12} aria-hidden /> : null}
                                                    </button>
                                                </th>
                                            ))}
                                            <th data-col="trend">Trend</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rows.map((p) => (
                                            <Fragment key={p.path}>
                                                <tr data-open={open === p.path}>
                                                    <td data-col="title">
                                                        <button type="button" aria-expanded={open === p.path} onClick={() => setOpen(open === p.path ? null : p.path)}>
                                                            <ChevronDown size={14} aria-hidden /><span><strong>{p.title}</strong><small>{p.path}</small></span>
                                                        </button>
                                                    </td>
                                                    <td data-col="views"><strong>{num(p.views)}</strong><span className="viz-track" aria-hidden><i style={{ '--w': p.views / max } as CSSProperties} /></span></td>
                                                    <td data-col="change">{compare ? <Delta now={p.views} before={p.previousViews} /> : '—'}</td>
                                                    <td data-col="visitors">{orDash(p.visitors)}</td>
                                                    <td data-col="time">{orDash(p.averageSeconds, duration)}</td>
                                                    <td data-col="trend"><Spark values={settled(report, p.trend)} /></td>
                                                </tr>
                                                <AnimatePresence initial={false}>
                                                    {open === p.path ? (
                                                        <tr className="dash-pages-more">
                                                            <td colSpan={6}>
                                                                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                                                                    <p>{num(p.views)} views{p.visitors === null ? '' : ` from about ${num(p.visitors)} browsers`}{p.averageSeconds === null ? '' : `, ${duration(p.averageSeconds)} visible per view`}. {percent(ratio(p.views, report.totals.pageviews), 1)} of all page views.</p>
                                                                    <LineChart partial={report.partial} height={180} name={`Views of ${p.title}`} labels={report.series.map((s) => s.label)} values={p.trend} format={num} />
                                                                </motion.div>
                                                            </td>
                                                        </tr>
                                                    ) : null}
                                                </AnimatePresence>
                                            </Fragment>
                                        ))}
                                    </tbody>
                                </table>
                                {rows.length ? null : <p className="adm-muted">No page matches. <button type="button" className="adm-link" onClick={() => { setQuery(''); setGroup('all'); }}>Clear filters</button></p>}
                            </Panel>
                            <Panel className="dash-span-4" title="Rising" note={compare ? 'Against the period before' : 'No comparison for this period'}>
                                {compare ? <Moves list={moves.filter((x) => x.c > 0).slice(0, 4)} empty="No page is up on the period before." /> : null}
                            </Panel>
                            <Panel className="dash-span-4" title="Falling" note={compare ? 'Against the period before' : 'No comparison for this period'}>
                                {compare ? <Moves list={moves.filter((x) => x.c < 0).reverse().slice(0, 4)} empty="No page is down on the period before." /> : null}
                            </Panel>
                            <Panel className="dash-span-4 dash-mid-full" title="Little visited" note="The pages with the fewest views">
                                <ul className="dash-quiet">
                                    {[...report.pages].sort((a, b) => a.views - b.views).slice(0, 4).map((p) => <motion.li key={p.path} layout="position"><span><strong>{p.title}</strong><small>{p.path}</small></span><span>{num(p.views)} {p.views === 1 ? 'view' : 'views'}</span></motion.li>)}
                                </ul>
                            </Panel>
                            <Panel className="dash-span-6" title="Views by section" note="Each section page with its entries">
                                <RankBars unit="views" total={report.totals.pageviews} bars={sections} />
                            </Panel>
                            <Panel className="dash-span-6" title="Longest on screen" note={`An estimate, for pages with at least ${THRESHOLDS.base} views`}>
                                {reads.length
                                    ? <RankBars unit="visible per view" format={duration} bars={reads.map((p) => ({ key: p.path, label: p.title, value: p.averageSeconds! }))} />
                                    : <p className="dash-unavailable">{report.gaps.visibleSeconds ? 'Visible time is not measured yet.' : 'No page has enough views in this period.'}</p>}
                            </Panel>
                        </div>
                    </div>
                );
            }}
        </AnalyticsFrame>
    );
}

function Moves({ list, empty }: { list: { p: PageStat; c: number }[]; empty: string }) {
    if (!list.length) return <p className="adm-muted">{empty}</p>;
    return (
        <ul className="dash-quiet">
            {list.map(({ p }) => <motion.li key={p.path} layout="position"><span><strong>{p.title}</strong><small>{num(p.previousViews!)} → {num(p.views)} views</small></span><Delta now={p.views} before={p.previousViews} /></motion.li>)}
        </ul>
    );
}
