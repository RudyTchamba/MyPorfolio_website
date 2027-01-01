/* Traffic: how visits change over the period, one measure at a time, and when they happen. */
import { motion } from 'motion/react';
import { useState } from 'react';
import { toDay, weekday } from '../analytics/dates';
import { num, percent, ratio } from '../analytics/format';
import { METRICS, type MetricKey } from '../analytics/metrics';
import type { Report } from '../analytics/types';
import { LineChart } from '../charts/LineChart';
import { Heatmap } from '../charts/marks';
import { AnalyticsFrame, metricView, Panel, seriesTable, values, WHY } from './parts';

const CHOICES: MetricKey[] = ['estimatedVisitors', 'sessions', 'pageviews', 'perSession', 'visibleTime', 'bounce'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const GRAIN = { hour: 'hour by hour', day: 'day by day', week: 'week by week', month: 'month by month' };
const UNIT = { hour: 'hour', day: 'day', week: 'week', month: 'month' };

export function TrafficPage({ site }: { site: 'a' | 'c' }) {
    const [metric, setMetric] = useState<MetricKey>('estimatedVisitors');
    return (
        <AnalyticsFrame site={site} title="Traffic" sub="How visits change, and when they happen">
            {(report, compare) => <Body report={report} compare={compare} metric={metric} setMetric={setMetric} />}
        </AnalyticsFrame>
    );
}

/** The shape of the period in three figures, from complete points only. */
function brief(report: Report) {
    const complete = report.series.filter((p, i) => p.totals && !(report.partial && i === report.series.length - 1));
    if (complete.length < 2 || report.granularity === 'hour') return [];
    const unit = UNIT[report.granularity];
    const sessions = complete.map((p) => p.totals!.sessions);
    const best = complete[sessions.indexOf(Math.max(...sessions))];
    const average = sessions.reduce((a, b) => a + b, 0) / sessions.length;
    const out = [
        { label: `Sessions per ${unit}, on average`, value: average.toFixed(average < 10 ? 1 : 0), note: `over ${complete.length} complete ${unit}s` },
        { label: `Busiest ${unit}`, value: best.label, note: `${num(best.totals!.sessions)} sessions` },
    ];
    if (report.granularity === 'day' && complete.length >= 7) {
        const mean = (weekend: boolean) => {
            const own = complete.filter((p) => weekday(toDay(p.start)) > 4 === weekend);
            return own.length ? own.reduce((a, p) => a + p.totals!.sessions, 0) / own.length : 0;
        };
        const week = mean(false), end = mean(true);
        if (week) out.push({ label: 'A weekend day, against a weekday', value: `${end >= week ? '+' : '−'}${percent(Math.abs(end - week) / week)}`, note: `${end.toFixed(0)} sessions against ${week.toFixed(0)}` });
    }
    return out;
}

function Body({ report, compare, metric, setMetric }: { report: Report; compare: boolean; metric: MetricKey; setMetric: (m: MetricKey) => void }) {
    const m = METRICS[metric];
    const slots = report.heatmap.flatMap((row, d) => row.map((v, h) => ({ d, h, v }))).filter((s) => s.v).sort((a, b) => b.v - a.v).slice(0, 5);
    const all = report.heatmap.flat().reduce((a, b) => a + b, 0);
    const series = values(report.series, metric);
    const facts = brief(report);
    const gap = metric === 'visibleTime' ? report.gaps.visibleSeconds : metric === 'estimatedVisitors' ? report.gaps.estimatedVisitors : undefined;
    return (
        <div className="dash-stack-v">
            {/* The figures are also the chart's selector: choose one to draw it. */}
            <div className="dash-tiles" role="group" aria-label="Measure shown in the chart">
                {CHOICES.map((key) => {
                    const view = metricView(key, report, compare);
                    return (
                        <button key={key} type="button" aria-pressed={metric === key} onClick={() => setMetric(key)}>
                            {metric === key ? <motion.i layoutId="dash-tile" aria-hidden /> : null}
                            <span>{view.m.label}</span>
                            <strong>{view.value}</strong>
                            {view.delta}
                            <small>{view.m.help}</small>
                        </button>
                    );
                })}
            </div>
            <div className="dash-grid">
                <Panel className="dash-span-12" title={`${m.label}, ${GRAIN[report.granularity]}`} note={[m.help, m.caveat].filter(Boolean).join(' ')} table={seriesTable(report, metric, compare)}
                    actions={compare && !gap ? <p className="dash-legend"><span><i data-kind="now" />This period</span><span><i data-kind="before" />Period before</span></p> : null}>
                    {series.every((v) => v === null)
                        ? <p className="dash-unavailable">{gap ? `${WHY[gap]}.` : 'No value to draw in this period.'}</p>
                        : <LineChart partial={report.partial} height={340} name={m.label} labels={report.series.map((p) => p.label)} values={series} previous={compare ? values(report.previousSeries, metric) : null} format={m.format} />}
                </Panel>
                {facts.length ? (
                    <dl className="dash-metrics dash-metrics-row dash-span-12" data-count={facts.length}>
                        {facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd><dd className="dash-help">{f.note}</dd></div>)}
                    </dl>
                ) : null}
                <Panel className="dash-span-8" title="When people visit" note="Sessions by day and hour, Douala time, over the period">
                    <Heatmap cells={report.heatmap} />
                </Panel>
                <Panel className="dash-span-4 dash-mid-full" title="Busiest times">
                    <ol className="dash-quiet">
                        {slots.map((s) => (
                            <li key={`${s.d}-${s.h}`}><span><strong>{DAYS[s.d]}</strong><small>{String(s.h).padStart(2, '0')}:00 – {String(s.h + 1).padStart(2, '0')}:00</small></span><span>{num(s.v)} · {percent(ratio(s.v, all), 1)}</span></li>
                        ))}
                    </ol>
                </Panel>
            </div>
        </div>
    );
}
