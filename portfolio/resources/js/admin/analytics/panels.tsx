/* Panels used by more than one screen: the observations, the way to contact, and phone beside computer. */
import { Link } from '@inertiajs/react';
import { AlertCircle, FileText, TrendingUp, Users } from 'lucide-react';
import { num, percent, ratio } from './format';
import { eventDef, EVENTS } from './events';
import { insights, THRESHOLDS, type Kind } from './insights';
import type { DeviceStat, Report } from './types';
import { Delta, Panel } from './parts';

const GROUPS: { kind: Kind; label: string; Icon: typeof Users }[] = [
    { kind: 'positive', label: 'Positive trends', Icon: TrendingUp },
    { kind: 'attention', label: 'Attention points', Icon: AlertCircle },
    { kind: 'content', label: 'Content insights', Icon: FileText },
    { kind: 'audience', label: 'Audience insights', Icon: Users },
];
const WHERE = { traffic: 'Traffic', 'page-views': 'Page views', interactions: 'Interactions', audience: 'Audience' };

export function Insights({ base, report, compare, comparisonAsked }: { base: string; report: Report; compare: boolean; comparisonAsked: boolean }) {
    const { enough, items } = insights(report, compare);
    const nothing = (kind: Kind) => (kind === 'positive' || kind === 'attention') && !compare
        ? comparisonAsked ? 'Nothing to compare this period with.' : 'Turn comparison on to see changes.'
        : 'Nothing notable in this period.';
    return (
        <Panel className="dash-span-12" title="What stands out" note="Fixed rules applied to this period’s figures. They say what happened, not why.">
            {enough ? (
                <div className="dash-insights">
                    {GROUPS.map(({ kind, label, Icon }) => {
                        const own = items.filter((i) => i.kind === kind);
                        return (
                            <section key={kind} data-kind={kind} aria-label={label}>
                                <h3><Icon size={15} aria-hidden />{label}</h3>
                                {own.length ? (
                                    <ul>
                                        {own.map((i) => (
                                            <li key={i.id}>
                                                <strong>{i.title}</strong>
                                                <p>{i.evidence}</p>
                                                {i.suggestion ? <p className="dash-suggest">{i.suggestion}</p> : null}
                                                {i.to ? <Link href={`${base}/${i.to}`}>{WHERE[i.to]}<span className="adm-sr">: {i.title}</span></Link> : null}
                                            </li>
                                        ))}
                                    </ul>
                                ) : <p className="adm-muted">{nothing(kind)}</p>}
                            </section>
                        );
                    })}
                </div>
            ) : <p className="adm-muted">Too little activity to say anything: observations need at least {THRESHOLDS.sessions} sessions in the period.</p>}
        </Panel>
    );
}

/** The actions that lead to you, each counted for what it is: a click is not a message. */
export function ContactPath({ report, compare, className, link }: { report: Report; compare: boolean; className: string; link?: { href: string; label: string } }) {
    const event = (id: string) => report.events.find((e) => e.id === id);
    const together = (ids: string[]) => {
        const own = ids.map(event).filter((e) => e !== undefined);
        return { now: own.reduce((a, e) => a + e.count, 0), before: compare ? own.reduce((a, e) => a + (e.previous ?? 0), 0) : null };
    };
    const contact = report.pages.find((p) => p.path === '/contact');
    const steps = [
        { label: 'Contact buttons clicked', kind: 'clicks', ...together(['cta-touch', 'cta-closing']) },
        { label: 'Contact page viewed', kind: 'views', now: contact?.views ?? 0, before: contact?.previousViews ?? null },
        { label: 'Contact form started', kind: 'started', ...together(['contact-start']) },
        { label: 'Contact form accepted', kind: 'completed', ...together(['contact-sent']) },
    ];
    const missing = EVENTS.filter((e) => e.contactAction && !event(e.id));
    return (
        <Panel className={className} title="From interest to contact" note="Actions, not people. Only an accepted form is a message." link={link}>
            <ol className="dash-path">
                {steps.map((s) => (
                    <li key={s.label} data-done={s.kind === 'completed'}>
                        <span><strong>{s.label}</strong><small>{s.kind}</small></span>
                        <span className="dash-path-value"><strong>{num(s.now)}</strong><Delta now={s.now} before={s.before} compare={compare} /></span>
                    </li>
                ))}
            </ol>
            <p className="dash-aside">
                Elsewhere: {['linkedin', 'github', 'profile-link'].map((id) => `${eventDef(id)!.label.replace(' link', '')} ${num(event(id)?.count ?? 0)}`).join(' · ')} · Project links {num(together(['source', 'hackathon']).now)}
            </p>
            {missing.map((e) => <p key={e.id} className="dash-aside">{e.label}: <strong>not measured</strong>. {e.missing}</p>)}
        </Panel>
    );
}

/** What differs between a phone and a computer. Tablets are shown only where there is room for them. */
export function Devices({ report, tablet = false, className, link }: { report: Report; tablet?: boolean; className: string; link?: { href: string; label: string } }) {
    const keys: DeviceStat['key'][] = tablet ? ['phone', 'desktop', 'tablet'] : ['phone', 'desktop'];
    const list = keys.map((k) => report.devices.find((d) => d.key === k)!);
    const share = (part: keyof Pick<DeviceStat, 'projectSessions' | 'researchSessions' | 'contactSessions'>) => (d: DeviceStat) => (d.sessions ? d[part] / d.sessions : null);
    const rows: { label: string; get: (d: DeviceStat) => number | null; format: (n: number) => string; gap?: (a: number, b: number) => string }[] = [
        { label: 'Sessions', get: (d) => d.sessions, format: num },
        { label: 'Share of visits', get: (d) => ratio(d.sessions, report.totals.sessions), format: (n) => percent(n) },
        { label: 'Pages per session', get: (d) => (d.sessions ? d.pageviews / d.sessions : null), format: (n) => n.toFixed(1), gap: (a, b) => signed(a - b, (n) => n.toFixed(1)) },
        ...(['projectSessions', 'researchSessions', 'contactSessions'] as const).map((part, i) => ({
            label: ['Opened a project', 'Opened research', 'Contact action'][i], get: share(part), format: (n: number) => percent(n), gap: (a: number, b: number) => `${signed((a - b) * 100, (n) => n.toFixed(0))} pts`,
        })),
    ];
    const small = list.some((d) => d.sessions < THRESHOLDS.sessions);
    return (
        <Panel className={className} title="Phone and computer compared" note={small ? 'Too few visits on one of them to compare with confidence.' : 'How visits differ with the size of the screen.'} link={link}>
            <table className="dash-devices">
                <thead>
                    <tr><th><span className="adm-sr">Measure</span></th>{list.map((d) => <th key={d.key} scope="col">{d.label}</th>)}{tablet ? null : <th scope="col">Phone − computer</th>}</tr>
                </thead>
                <tbody>
                    {rows.map((r) => {
                        const values = list.map(r.get);
                        return (
                            <tr key={r.label}>
                                <th scope="row">{r.label}</th>
                                {values.map((v, i) => <td key={list[i].key}>{v === null ? '—' : r.format(v)}</td>)}
                                {tablet ? null : <td>{r.gap && values[0] !== null && values[1] !== null ? r.gap(values[0], values[1]) : ''}</td>}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </Panel>
    );
}
const signed = (n: number, format: (n: number) => string) => `${Number(format(Math.abs(n))) === 0 ? '' : n > 0 ? '+' : '−'}${format(Math.abs(n))}`;
