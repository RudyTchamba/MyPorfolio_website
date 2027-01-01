/* Audience: where visits come from and what they are made with. Aggregate counts only. */
import { ShieldCheck } from 'lucide-react';
import { num, percent, ratio } from './format';
import type { Report, Share } from './types';
import { Donut, RankBars } from './marks';
import { shareBars } from './figures';
import { Devices } from './panels';
import { AnalyticsFrame, Delta, Panel, why, type TableData } from './parts';

export function AudiencePage() {
    return (
        <AnalyticsFrame title="Audience" sub="Where visits come from, and on what they are made">
            {(report, compare) => <Body report={report} compare={compare} />}
        </AnalyticsFrame>
    );
}

function Body({ report, compare }: { report: Report; compare: boolean }) {
    const total = report.totals.sessions;
    const table = (list: Share[]): TableData => ({
        head: ['Name', 'Sessions', 'Share', ...(compare ? ['Period before'] : [])],
        rows: list.map((s) => [s.label, num(s.sessions), percent(ratio(s.sessions, total), 1), ...(compare ? [num(s.previous ?? 0)] : [])]),
    });
    const bars = (list: Share[]) => list.some((s) => s.sessions) ? <RankBars unit="sessions" total={total} bars={shareBars(list, compare).filter((b) => b.value)} /> : <p className="adm-muted">Nothing in this period.</p>;
    return (
        <div className="dash-stack-v">
            <div className="dash-grid">
                <Panel className="dash-span-6" title="Sources" note="How a visit started" table={table(report.sources)}>{bars(report.sources)}</Panel>
                <Panel className="dash-span-6" title="Referring sites" note="The sites that sent visits. Direct visits have none.">
                    <div className="dash-table" tabIndex={0}>
                        <table>
                            <thead><tr><th>Site</th><th>Sessions</th>{compare ? <th>Change</th> : null}</tr></thead>
                            <tbody>
                                {[...report.referrers].sort((a, b) => Number(a.key === 'others') - Number(b.key === 'others') || b.sessions - a.sessions).map((r) => (
                                    <tr key={r.key}><td>{r.label}</td><td>{num(r.sessions)}</td>{compare ? <td><Delta now={r.sessions} before={r.previous} /></td> : null}</tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Panel>
                <Devices className="dash-span-8" report={report} tablet />
                <Panel className="dash-span-4 dash-mid-full" title="Devices" note="Share of sessions" table={table(report.devices.map((d) => ({ key: d.key, label: d.label, sessions: d.sessions, previous: d.previousSessions })))}>
                    <Donut unit="sessions" parts={report.devices.map((d) => ({ key: d.key, label: d.label, value: d.sessions }))} />
                </Panel>
                {report.countries ? (
                    <Panel className="dash-span-12" title="Countries" note="Country only: no city, no address" table={table(report.countries)}>{bars(report.countries)}</Panel>
                ) : (
                    <Panel className="dash-span-12" title="Countries">
                        <p className="dash-unavailable">{why(report.gaps.countries ?? 'not-measured', report)}. No country is shown rather than a guess.</p>
                    </Panel>
                )}
                <Panel className="dash-span-6" title="Browsers" table={table(report.browsers)}>{bars(report.browsers)}</Panel>
                <Panel className="dash-span-6" title="Operating systems" table={table(report.systems)}>{bars(report.systems)}</Panel>
            </div>
            <p className="dash-privacy"><ShieldCheck size={17} aria-hidden />Totals only: no names, no network addresses, no individual visitor to follow, and a country at most. Estimated visitors count browsers that kept an anonymous identifier, not people.</p>
        </div>
    );
}
