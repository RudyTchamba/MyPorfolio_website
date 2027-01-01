/* What every analytics screen is built from: page heading, period filter, demo notice, change marker,
   panels that can also be read as a table, and every state the figures can be in. */
import { motion } from 'motion/react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, FlaskConical, Info, Minus, Table2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { change, num, percent } from '../analytics/format';
import { earliest, lengthOf, longDate, rangeLabel, previousOf, RETENTION, todayIso } from '../analytics/dates';
import { METRICS, shown, type MetricKey } from '../analytics/metrics';
import { analytics, preview, setPeriod, usePeriod, useReport } from '../analytics/source';
import type { Gap, Preset, Report } from '../analytics/types';
import '../charts/charts.css';
import './dashboard.css';

export function Head({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
    return (
        <div className="adm-head">
            <div><h1>{title}</h1>{sub ? <p>{sub}</p> : null}</div>
            <div className="adm-actions">{children}</div>
        </div>
    );
}

export const WHY: Record<Gap, string> = {
    'not-measured': 'Not measured yet',
    retention: `Only for the last ${RETENTION.detailMonths} months: older detailed events are deleted`,
};

/**
 * Direction, sign and word: never colour alone. A rate is compared in points; a very small count by the
 * number itself, since a percentage of almost nothing says nothing.
 */
export function Delta({ now, before, lowerIsBetter = false, compare = true, points = false, fraction = false }: { now: number | null; before: number | null; lowerIsBetter?: boolean; compare?: boolean; points?: boolean; fraction?: boolean }) {
    if (!compare || now === null) return null;
    if (before === null) return <span className="dash-delta" data-tone="flat" title="The period before cannot be measured">no comparison</span>;
    const difference = now - before;
    const small = !points && !fraction && before < 10;
    const c = small || points ? difference : change(now, before)!;
    const flat = points ? Math.abs(difference) < 0.0005 : small ? difference === 0 : Math.abs(c) < 0.005;
    const good = lowerIsBetter ? c < 0 : c > 0;
    const Icon = flat ? Minus : c > 0 ? ArrowUpRight : ArrowDownRight;
    const size = points ? `${(Math.abs(difference) * 100).toFixed(1)} pts` : small ? num(Math.abs(difference)) : percent(Math.abs(c), Math.abs(c) < 0.1 ? 1 : 0);
    return (
        <span className="dash-delta" data-tone={flat || small ? 'flat' : good ? 'good' : 'bad'} title={`${flat ? 'No change' : `${difference > 0 ? 'Up' : 'Down'} ${size}`} on the period before`}>
            <Icon size={13} aria-hidden />
            {flat ? (points ? '0 pts' : '0%') : `${difference > 0 ? '+' : '−'}${size}`}
            <span className="adm-sr">{flat ? 'unchanged' : small ? '' : good ? ', better' : ', worse'} than the period before</span>
        </span>
    );
}

/** A figure with its change and, for a rate, the two counts behind it. */
export function metricView(key: MetricKey, report: Report, compare: boolean) {
    const m = METRICS[key], { totals, previous } = report;
    const before = previous ? m.get(previous) : null;
    const counts = m.rate?.(totals);
    const why = key === 'estimatedVisitors' ? report.gaps.estimatedVisitors : key === 'visibleTime' ? report.gaps.visibleSeconds : undefined;
    return {
        m,
        value: shown(m, totals),
        delta: <Delta now={m.get(totals)} before={before} lowerIsBetter={m.lowerIsBetter} points={!!m.rate} fraction={key === 'perSession'} compare={compare} />,
        was: compare && previous && before !== null ? `was ${m.format(before)}` : '',
        context: why ? WHY[why] : counts && counts[1] ? `${num(counts[0])} of ${num(counts[1])} sessions` : '',
    };
}

export function DemoBadge() {
    return analytics.demo ? <span className="dash-demo" title="Generated for the prototype. Nothing is measured yet."><FlaskConical size={13} aria-hidden />Demonstration data</span> : null;
}

/** Prototype only: shows the screens as they would be in each situation. */
function Situation() {
    return preview ? <SituationPicker {...preview} /> : null;
}
function SituationPicker({ scenarios, use, set }: NonNullable<typeof preview>) {
    const current = use();
    return (
        <label className="dash-situation">
            <span>Situation</span>
            <select value={current} onChange={(e) => set(e.target.value as typeof current)}>
                {scenarios.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
        </label>
    );
}

const PRESETS: { key: Preset; label: string }[] = [
    { key: 'today', label: 'Today' }, { key: '7d', label: '7 days' }, { key: '30d', label: '30 days' },
    { key: '90d', label: '90 days' }, { key: '12m', label: '12 months' }, { key: 'custom', label: 'Custom' },
];

/** One row of filters, above everything it changes. */
export function PeriodBar() {
    const { preset, custom, compare, range } = usePeriod();
    const today = todayIso();
    const [draft, setDraft] = useState(custom);
    const error = !draft.from || !draft.to ? 'Choose both dates.'
        : draft.from > draft.to ? 'The first date is after the second.'
        : draft.to > today ? 'Figures stop today.'
        : draft.from < earliest(today) || lengthOf(draft) > 366 ? 'Choose a period of one year at most, within the last two years.' : '';
    const edit = (next: Partial<typeof draft>) => {
        const value = { ...draft, ...next };
        setDraft(value);
        if (value.from && value.to && value.from <= value.to && value.to <= today && value.from >= earliest(today) && lengthOf(value) <= 366) setPeriod({ custom: value });
    };
    const before = previousOf(range);
    return (
        <div className="dash-period">
            <div className="adm-seg" role="group" aria-label="Period">
                {PRESETS.map((p) => (
                    <button key={p.key} type="button" aria-pressed={preset === p.key} onClick={() => { if (p.key === 'custom') { setDraft(range); setPeriod({ preset: 'custom', custom: range }); } else setPeriod({ preset: p.key }); }}>{p.label}</button>
                ))}
            </div>
            <label className="adm-check dash-compare"><input type="checkbox" checked={compare} onChange={(e) => setPeriod({ compare: e.target.checked })} />Compare with the period before</label>
            {preset === 'custom' ? (
                <div className="dash-custom">
                    <label>From<input type="date" value={draft.from} min={earliest(today)} max={today} onChange={(e) => edit({ from: e.target.value })} /></label>
                    <label>To<input type="date" value={draft.to} min={earliest(today)} max={today} onChange={(e) => edit({ to: e.target.value })} /></label>
                    {error ? <p className="adm-error" role="alert">{error}</p> : null}
                </div>
            ) : null}
            <p className="dash-range" aria-live="polite">{rangeLabel(range)}<span> · Douala time{compare ? ` · compared with ${rangeLabel(before)}${range.to === today ? ', up to the same hour' : ''}` : ''}</span></p>
        </div>
    );
}

/** A state that replaces the figures: it says why there are none, and never prints zeros instead. */
function State({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
    return <div className="adm-empty dash-state"><h2>{title}</h2>{children}{action}</div>;
}

function Figures({ report, compare, children }: { report: Report; compare: boolean; children: (report: Report, compare: boolean) => ReactNode }) {
    const since = report.measuredSince;
    const lastDays = (preset: Preset, label: string) => <button type="button" className="adm-btn" onClick={() => setPeriod({ preset })}>{label}</button>;
    if (report.status === 'never' || !since) return <State title="No event recorded yet"><p>Figures appear here once the public site starts sending events. This is not the same as having had no visitor.</p></State>;
    if (report.status === 'before') return <State title="Nothing was measured then" action={lastDays('30d', 'Show the last 30 days')}><p>Measurement started on {longDate(since)}.</p></State>;
    if (report.status === 'quiet') {
        return (
            <State title="No visit recorded in this period" action={lastDays('90d', 'Show the last 90 days')}>
                <p>Either nobody came, or visits could not be recorded: blocked, refused, or collection switched off.</p>
                {report.previous?.sessions ? <p>The period before had {num(report.previous.sessions)} sessions.</p> : null}
            </State>
        );
    }
    const notes = [
        since > report.range.from ? `Measurement started on ${longDate(since)}, so only part of this period is covered.` : '',
        compare && !report.previous ? (since > report.range.from ? 'Nothing to compare with yet.' : `No comparison: the period before (from ${longDate(report.previousRange.from)}) is not wholly measured.`) : '',
        report.gaps.previousVisitors ? `Estimated visitors are not compared: the period before is older than ${RETENTION.detailMonths} months.` : '',
        report.partial && lengthOf(report.range) === 1 ? 'Today is not over: figures will still rise.' : '',
    ].filter(Boolean);
    return (
        <>
            {notes.length ? <p className="dash-note" role="note"><Info size={15} aria-hidden /><span>{notes.join(' ')}</span></p> : null}
            {children(report, compare && !!report.previous)}
        </>
    );
}

/** The frame of an analytics page: heading, filter, then the report or the state it is in. */
export function AnalyticsFrame({ site, title, sub, actions, children }: { site: 'a' | 'c'; title: string; sub: string; actions?: ReactNode; children: (report: Report, compare: boolean) => ReactNode }) {
    const { range, compare } = usePeriod();
    const { report, loading, error, retry } = useReport(range, site);
    return (
        <>
            <Head title={title} sub={sub}><Situation /><DemoBadge />{actions}</Head>
            <PeriodBar />
            {error ? (
                <div role="alert"><State title="The figures could not be loaded" action={<button type="button" className="adm-btn" onClick={retry}>Try again</button>}><p>Your content is not affected.{report ? ' What follows is the last answer received.' : ''}</p></State></div>
            ) : null}
            {report ? (
                <div className="dash" data-stale={loading || error} aria-busy={loading}><Figures report={report} compare={compare}>{children}</Figures></div>
            ) : error ? null : <div className="adm-skeleton" aria-busy="true" aria-label="Loading figures"><span /><span /><span /><span /><span /></div>}
        </>
    );
}

export type TableData = { head: string[]; rows: (string | number)[][] };

/** A titled area of the page. A panel with a chart can also show the same figures as a table. */
export function Panel({ title, note, actions, table, link, className = '', children }: { title: string; note?: string; actions?: ReactNode; table?: TableData; link?: { href: string; label: string }; className?: string; children: ReactNode }) {
    const [asTable, setAsTable] = useState(false);
    return (
        <motion.section className={`dash-panel ${className}`} aria-label={title} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
            <header>
                <div><h2>{title}</h2>{note ? <p>{note}</p> : null}</div>
                <div className="dash-panel-tools">
                    {actions}
                    {table ? <button type="button" className="adm-icon" aria-pressed={asTable} aria-label={`Show ${title} as a table`} title="Table view" onClick={() => setAsTable(!asTable)}><Table2 size={16} aria-hidden /></button> : null}
                </div>
            </header>
            {table && asTable ? (
                <div className="dash-table" tabIndex={0}>
                    <table>
                        <thead><tr>{table.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
                        <tbody>{table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
                    </table>
                </div>
            ) : children}
            {link ? <a className="dash-more" href={link.href}>{link.label}<ArrowRight size={14} aria-hidden /></a> : null}
        </motion.section>
    );
}

export const seriesTable = (report: Report, key: MetricKey, compare: boolean): TableData => ({
    head: ['Period', METRICS[key].label, ...(compare ? ['Period before'] : [])],
    rows: report.series.map((p, i) => [
        p.label,
        p.totals ? shown(METRICS[key], p.totals) : 'not measured',
        ...(compare ? [report.previousSeries[i]?.totals ? shown(METRICS[key], report.previousSeries[i].totals!) : 'not measured'] : []),
    ]),
});

/** A series of one figure, with gaps where nothing was measured. */
export const values = (points: Report['series'], key: MetricKey) => points.map((p) => (p.totals ? METRICS[key].get(p.totals) : null));

/** Without today's unfinished point, which would draw every trend as falling. */
export const settled = (report: Report, list: (number | null)[]) => (report.partial && list.length > 2 ? list.slice(0, -1) : list).filter((v): v is number => v !== null);
