/* The definition of every figure, in one place: screens and observations read it from here. */
import { duration, num, percent } from './format';
import type { Totals } from './types';

export type MetricKey =
    | 'estimatedVisitors' | 'sessions' | 'pageviews' | 'projectRate' | 'researchRate' | 'contactRate'
    | 'perSession' | 'visibleTime' | 'bounce' | 'interactions';

export type Metric = {
    label: string;
    /** One line, shown under the figure. */
    help: string;
    /** What the figure cannot tell, shown where there is room. */
    caveat?: string;
    /** Null when it cannot be known, for instance a rate over no session at all. */
    get: (t: Totals) => number | null;
    format: (n: number) => string;
    /** A rate: its change is counted in points, and it is read with its two counts. */
    rate?: (t: Totals) => [number, number];
    lowerIsBetter?: boolean;
};

const over = (a: number | null, b: number) => (a === null || !b ? null : a / b);
const share = (label: string, help: string, part: (t: Totals) => number, caveat: string): Metric => ({
    label, help, caveat,
    get: (t) => over(part(t), t.sessions),
    format: (n) => percent(n, 1),
    rate: (t) => [part(t), t.sessions],
});

export const METRICS: Record<MetricKey, Metric> = {
    estimatedVisitors: {
        label: 'Estimated visitors', help: 'Distinct browsers seen in the period.', format: num, get: (t) => t.estimatedVisitors,
        caveat: 'Not people: two devices count twice, a cleared browser counts again, a refusal is not counted.',
    },
    sessions: { label: 'Sessions', help: 'Visits. One ends after 30 quiet minutes.', format: num, get: (t) => t.sessions },
    pageviews: { label: 'Page views', help: 'Pages opened, including changes of screen.', format: num, get: (t) => t.pageviews },
    projectRate: share('Project engagement', 'Sessions that opened a project page.', (t) => t.projectSessions, 'Opening is not reading.'),
    researchRate: share('Research engagement', 'Sessions that opened a research page.', (t) => t.researchSessions, 'Opening is not reading.'),
    contactRate: share('Contact action rate', 'Sessions that tried to reach you.', (t) => t.contactSessions, 'A click on a contact button is an intention, not a message received.'),
    perSession: { label: 'Pages per session', help: 'Page views divided by sessions.', format: (n) => n.toFixed(1), get: (t) => over(t.pageviews, t.sessions) },
    visibleTime: {
        label: 'Average visible time', help: 'Time on screen, per session.', format: duration, get: (t) => over(t.visibleSeconds, t.sessions),
        caveat: 'An estimate: a closed or sleeping tab may not report its last moments.',
    },
    bounce: {
        label: 'Bounce rate', help: 'Sessions with one page and no interaction.', format: (n) => percent(n, 1), lowerIsBetter: true,
        get: (t) => over(t.bounces, t.sessions), rate: (t) => [t.bounces, t.sessions],
        caveat: 'A visitor may find everything on one page, so a high rate is not always bad.',
    },
    interactions: { label: 'Interactions', help: 'Clicks and taps on tracked controls.', format: num, get: (t) => t.interactions },
};

/** A figure as text; an unknown one is a dash, never a zero. */
export const shown = (metric: Metric, totals: Totals) => {
    const value = metric.get(totals);
    return value === null ? '—' : metric.format(value);
};
