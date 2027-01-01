/* The Overview: how the site is doing, what stands out, what draws people, and, separately, the state of
   the content. Detail lives on the four analytics pages. */
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowDown, Plus } from 'lucide-react';
import { useState } from 'react';
import { eventDef } from '../analytics/events';
import { num, percent, ratio } from '../analytics/format';
import { METRICS, type MetricKey } from '../analytics/metrics';
import { usePeriod } from '../analytics/source';
import type { Report } from '../analytics/types';
import { LineChart } from '../charts/LineChart';
import { RankBars, Spark } from '../charts/marks';
import { person } from '../content';
import { useStore } from '../store';
import { ContentOverview } from './Content';
import { shareBars } from './figures';
import { ContactPath, Devices, Insights } from './panels';
import { AnalyticsFrame, Delta, metricView, Panel, seriesTable, settled, values, WHY } from './parts';

const SECONDARY: MetricKey[] = ['sessions', 'pageviews', 'projectRate', 'researchRate', 'contactRate'];
const CHARTED: MetricKey[] = ['estimatedVisitors', 'sessions', 'pageviews'];

export function Overview({ base, site }: { base: string; site: 'a' | 'c' }) {
    const { collections } = useStore();
    const drafts = Object.values(collections).flat().filter((x) => x.draft).length;
    const reduced = useReducedMotion();
    const toContent = () => {
        const title = document.getElementById('dash-content-title');
        title?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
        title?.focus({ preventScroll: true });
    };
    return (
        <>
            <AnalyticsFrame
                site={site} title="Overview"
                sub={`Good to see you, ${person.first}. ${drafts ? `${drafts} ${drafts === 1 ? 'entry is' : 'entries are'} waiting to be published.` : 'Everything is published.'}`}
                actions={<><button type="button" className="adm-btn" onClick={toContent}><ArrowDown size={16} aria-hidden />Your content</button><a className="adm-btn adm-btn-main" href={`${base}/projects/new`}><Plus size={16} aria-hidden />New project</a><a className="adm-btn" href={`${base}/pages`}>Edit homepage</a></>}
            >
                {(report, compare) => <Visits base={base} report={report} compare={compare} />}
            </AnalyticsFrame>
            <ContentOverview base={base} />
        </>
    );
}

function Visits({ base, report, compare }: { base: string; report: Report; compare: boolean }) {
    const [metric, setMetric] = useState<MetricKey>('estimatedVisitors');
    const asked = usePeriod().compare;
    const { totals } = report;
    const lead = metricView('estimatedVisitors', report, compare);
    const topPages = [...report.pages].sort((a, b) => b.views - a.views);
    const work = topPages.filter((p) => p.detail).slice(0, 5);
    const actions = report.events.filter((e) => !['navigation', 'presentation', 'contact'].includes(eventDef(e.id)!.category)).sort((a, b) => b.count - a.count).slice(0, 5);
    const sent = report.events.find((e) => e.id === 'contact-sent')!;
    const m = METRICS[metric];

    return (
        <div className="dash-stack-v">
            <section className="dash-headline" aria-label="Key figures">
                <div className="dash-hero">
                    <p>{lead.m.label}</p>
                    <strong><Counted value={lead.value} /></strong>
                    <p>{lead.delta}{lead.was ? <span>{lead.was}</span> : null}</p>
                    <Spark values={settled(report, values(report.series, 'estimatedVisitors'))} width={260} height={46} />
                    <p className="dash-help">{lead.m.help} {report.gaps.estimatedVisitors ? WHY[report.gaps.estimatedVisitors] + '.' : totals.sessions ? `From the ${percent(ratio(totals.identifiedSessions, totals.sessions))} of sessions that kept an identifier.` : ''}</p>
                </div>
                <dl className="dash-metrics dash-metrics-3">
                    {SECONDARY.map((key) => {
                        const view = metricView(key, report, compare);
                        return (
                            <div key={key}>
                                <dt>{view.m.label}</dt>
                                <dd><Counted value={view.value} /></dd>
                                <dd className="dash-change">{view.delta}{view.was ? <span>{view.was}</span> : null}</dd>
                                <dd className="dash-help">{view.m.help}{view.context ? <b>{view.context}</b> : null}</dd>
                            </div>
                        );
                    })}
                    <div>
                        <dt>Forms accepted</dt>
                        <dd><Counted value={num(sent.count)} /></dd>
                        <dd className="dash-change"><Delta now={sent.count} before={sent.previous} compare={compare} />{compare && sent.previous !== null ? <span>was {num(sent.previous)}</span> : null}</dd>
                        <dd className="dash-help">Contact messages the server took in.</dd>
                    </div>
                </dl>
            </section>

            <div className="dash-grid">
                <Insights base={base} report={report} compare={compare} comparisonAsked={asked} />

                <Panel
                    className="dash-span-8" title="Traffic over time" note={compare ? 'Solid: this period. Dashed: the period before.' : undefined}
                    table={seriesTable(report, metric, compare)} link={{ href: `${base}/traffic`, label: 'Traffic in detail' }}
                    actions={<div className="adm-seg" role="group" aria-label="Measure">{CHARTED.map((k) => <button key={k} type="button" aria-pressed={metric === k} onClick={() => setMetric(k)}>{k === 'estimatedVisitors' ? 'Visitors' : METRICS[k].label}</button>)}</div>}
                >
                    <LineChart partial={report.partial} name={m.label} labels={report.series.map((p) => p.label)} values={values(report.series, metric)} previous={compare ? values(report.previousSeries, metric) : null} format={m.format} />
                </Panel>
                <ContactPath className="dash-span-4 dash-mid-full" report={report} compare={compare} link={{ href: `${base}/interactions`, label: 'Every button and link' }} />

                <Panel
                    className="dash-span-6" title="Most visited pages" note="Page views, and the change on each"
                    table={{ head: ['Page', 'Views', ...(compare ? ['Period before'] : [])], rows: topPages.slice(0, 6).map((p) => [p.title, num(p.views), ...(compare ? [num(p.previousViews ?? 0)] : [])]) }}
                    link={{ href: `${base}/page-views`, label: `All ${report.pages.length} pages` }}
                >
                    <RankBars unit="views" total={totals.pageviews} bars={topPages.slice(0, 6).map((p) => ({ key: p.path, label: p.title, value: p.views, extra: <Delta now={p.views} before={p.previousViews} compare={compare} />, detail: p.visitors === null ? null : <p><strong>{num(p.visitors)}</strong>estimated visitors</p> }))} />
                </Panel>
                <Panel
                    className="dash-span-6" title="Where visits come from" note="Sessions"
                    table={{ head: ['Source', 'Sessions', ...(compare ? ['Period before'] : [])], rows: report.sources.map((s) => [s.label, num(s.sessions), ...(compare ? [num(s.previous ?? 0)] : [])]) }}
                    link={{ href: `${base}/audience`, label: 'Audience' }}
                >
                    <RankBars unit="sessions" total={totals.sessions} bars={shareBars(report.sources, compare)} />
                </Panel>

                <Panel className="dash-span-7" title="Projects and research getting attention" note="Views of each entry’s own page" link={{ href: `${base}/page-views`, label: 'Compare every page' }}>
                    <ul className="dash-attention">
                        {work.map((p, i) => (
                            <motion.li key={p.path} layout="position">
                                <span className="dash-rank">{i + 1}</span>
                                <span className="dash-attention-name"><strong>{p.title}</strong><small>{p.section === 'research' ? 'Research' : 'Project'}</small></span>
                                <Spark values={settled(report, p.trend)} />
                                <span className="dash-attention-value"><strong>{num(p.views)}</strong><Delta now={p.views} before={p.previousViews} compare={compare} /></span>
                            </motion.li>
                        ))}
                    </ul>
                </Panel>
                <Panel className="dash-span-5" title="Most frequent actions" note="Clicks, leaving aside menus, display controls and contact">
                    <RankBars unit="clicks" bars={actions.map((e) => ({ key: e.id, label: eventDef(e.id)!.label, value: e.count, extra: <Delta now={e.count} before={e.previous} compare={compare} /> }))} />
                </Panel>

                <Devices className="dash-span-12" report={report} link={{ href: `${base}/audience`, label: 'Devices, browsers and countries' }} />
            </div>
        </div>
    );
}

/** A figure that changes slides into place rather than blinking. */
function Counted({ value }: { value: string }) {
    return (
        <span className="dash-counted">
            <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={value} initial={{ y: '60%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '-60%', opacity: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>{value}</motion.span>
            </AnimatePresence>
        </span>
    );
}
