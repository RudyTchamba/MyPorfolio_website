/**
 * DEMONSTRATION FIGURES. Nothing here was measured.
 *
 * Every number is derived from the calendar date by a fixed pseudo-random sequence, so it stays the same
 * from one visit to the next and the parts always add up: page views across pages, sessions across
 * sources, countries and devices. Only the names of pages, projects and research entries are real.
 * This file is the whole of the fake data: replace `demoSource` in `source.ts` and delete it.
 */
import { projects, researchEntries } from '../content';
import { addDays, earliest, granularityOf, hourNow, lengthOf, monthLabel, monthsBefore, previousOf, RETENTION, shortDate, todayIso, toDay, weekday } from './dates';
import { EVENTS } from './events';
import { ZONE, type AnalyticsSource, type DeviceStat, type PageStat, type Point, type Range, type Report, type SectionKey, type Share, type Totals } from './types';

/* ---------- Situations the dashboard must cope with, selectable in the prototype ---------- */

export const SCENARIOS = [
    { key: 'typical', label: 'Two years of traffic' },
    { key: 'new', label: 'Measured for 12 days only' },
    { key: 'quiet', label: 'No visit for 5 weeks' },
    { key: 'empty', label: 'No event recorded yet' },
    { key: 'partial', label: 'Some figures not measured' },
    { key: 'slow', label: 'Slow network' },
    { key: 'error', label: 'Loading fails once' },
] as const;
export type Scenario = (typeof SCENARIOS)[number]['key'];

let scenario: Scenario = 'typical';
let failed = false;
export const getScenario = () => scenario;
export const setScenario = (next: Scenario) => { scenario = next; failed = false; };

/* ---------- What the invented site looks like ---------- */

type PageSpec = { path: string; title: string; section: SectionKey; detail: boolean; weight: number; seconds: number; rise: number };
const page = (path: string, title: string, section: SectionKey, weight: number, seconds: number, rise = 0, detail = false): PageSpec => ({ path, title, section, weight, seconds, rise, detail });

const PAGES: PageSpec[] = [
    page('/', 'Home', 'home', 30, 46), page('/about', 'About', 'about', 9, 88, 0.3), page('/projects', 'Projects', 'projects', 13, 52),
    ...projects.map((p, i) => page(`/projects/${p.slug}`, p.title, 'projects', [9, 3.4, 2.8, 2.6, 1.6, 0.9, 0.5][i] ?? 0.8, 70 + ((i * 37) % 90), i === 0 ? 1.4 : i === 4 ? -0.5 : 0, true)),
    page('/research', 'Research', 'research', 5.5, 58, 0.4),
    ...researchEntries.filter((r) => !r.draft).map((r, i) => page(`/research/${r.slug}`, r.short, 'research', [3.2, 1.3, 0.9][i] ?? 0.7, 130 - i * 24, i === 0 ? 0.9 : 0, true)),
    page('/experience', 'Experience', 'experience', 5.5, 49), page('/education', 'Education', 'education', 2.4, 31),
    page('/certifications', 'Certifications', 'certifications', 3.2, 38), page('/achievements', 'Achievements', 'achievements', 2.8, 34, 0.5),
    page('/contact', 'Contact', 'contact', 4.6, 41),
];

/** How often each control is used, per session. A control the site lacks has no rate. */
const RATES: Record<string, number> = {
    'cta-touch': 0.062, 'cta-closing': 0.031, 'contact-start': 0.034, 'contact-sent': 0.011,
    linkedin: 0.104, github: 0.087, source: 0.043, hackathon: 0.018,
    'project-open': 0.29, 'research-open': 0.11, 'cta-work': 0.17, 'cta-about': 0.048, certificate: 0.057,
    menu: 0.52, 'nav-mode': 0.046, theme: 0.058, language: 0.071,
    pillar: 0.21, curtain: 0.094, 'slides-pause': 0.012, 'covers-pause': 0.039,
    column: 0.19, row: 0.16, story: 0.024,
};
const TRACKED = EVENTS.filter((e) => !e.missing);

const KEYS = {
    sources: [['direct', 'Direct', 0.3], ['search', 'Search engines', 0.27], ['social', 'Social networks', 0.26], ['referral', 'Links on other sites', 0.14], ['other', 'Other', 0.03]],
    /** Referrers split their source, so the two tables always agree. */
    referrers: [['google', 'google.com', 'search', 0.92], ['bing', 'bing.com', 'search', 0.08], ['linkedin', 'linkedin.com', 'social', 0.82], ['x', 'x.com', 'social', 0.18], ['github', 'github.com', 'referral', 0.55], ['itu', 'aiforgood.itu.int', 'referral', 0.27], ['others', 'Other sites', 'referral', 0.18]],
    countries: [['CM', 'Cameroon', 0.44], ['FR', 'France', 0.17], ['US', 'United States', 0.1], ['AE', 'United Arab Emirates', 0.07], ['NG', 'Nigeria', 0.07], ['DE', 'Germany', 0.05], ['CA', 'Canada', 0.04], ['other', 'Other countries', 0.06]],
    devices: [['phone', 'Phone', 0.56], ['desktop', 'Computer', 0.39], ['tablet', 'Tablet', 0.05]],
    /** Browsers and systems are split per device, for the same reason: [phone, computer, tablet]. */
    browsers: [['chrome', 'Chrome', [0.8, 0.69, 0.45]], ['safari', 'Safari', [0.16, 0.06, 0.52]], ['edge', 'Edge', [0.005, 0.12, 0]], ['firefox', 'Firefox', [0.01, 0.11, 0.01]], ['other', 'Other browsers', [0.025, 0.02, 0.02]]],
    systems: [['android', 'Android', [0.82, 0, 0.42]], ['windows', 'Windows', [0, 0.68, 0]], ['ios', 'iOS and iPadOS', [0.18, 0, 0.58]], ['macos', 'macOS', [0, 0.17, 0]], ['linux', 'Linux', [0, 0.15, 0]]],
} as const;

const HOURS = [1, 0.6, 0.4, 0.3, 0.3, 0.5, 1.1, 2.2, 3.6, 4.9, 5.4, 4.8, 3.9, 4.1, 4.9, 5, 4.4, 3.9, 4.1, 4.8, 5.3, 4.4, 3, 1.8];

/* ---------- One day ---------- */

function random(seed: number) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

/** Whole numbers in the given proportions that add up to `total` exactly. */
function split(total: number, weights: number[]) {
    const all = sum(weights) || 1;
    const exact = weights.map((w) => (total * w) / all);
    const out = exact.map(Math.floor);
    let left = total - sum(out);
    for (const [, i] of exact.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0])) {
        if (left-- <= 0) break;
        out[i]++;
    }
    return out;
}

/** Each of `total` falls in one of the shares by chance, so that a small one is not rounded away day after day. */
function draw(total: number, weights: number[], room: number[], r: () => number) {
    const out = weights.map(() => 0);
    for (let k = 0; k < total; k++) {
        const open = weights.map((w, i) => (out[i] < room[i] ? w : 0));
        let x = r() * sum(open);
        const i = open.findIndex((w) => w > 0 && (x -= w) <= 0);
        if (i >= 0) out[i]++;
    }
    return out;
}

/** Sessions, identifiers and everything else that adds up from one day to the next. */
type Day = {
    sessions: number; identified: number; visitors: number; bounces: number; seconds: number; hours: number[];
    projectSessions: number; researchSessions: number; contactSessions: number;
    views: number[]; pageVisitors: number[]; events: number[];
    sources: number[]; referrers: number[]; countries: number[]; browsers: number[]; systems: number[];
    /** Per device: sessions, page views, and sessions reaching a project, research, contact. */
    devices: number[]; devicePages: number[]; deviceProjects: number[]; deviceResearch: number[]; deviceContact: number[];
};

const cache = new Map<string, Day>();

/** One day of activity. `upto` cuts the day after that hour: today is not over. */
function dayOf(day: number, start: number, upto: number): Day {
    const id = `${day}:${upto}`;
    const found = cache.get(id);
    if (found) return found;
    const r = random(Math.imul(day, 2654435761));
    const noise = (spread: number) => 1 - spread + r() * spread * 2;
    const age = Math.max(0, day - start) / 730;
    const week = [1.14, 1.2, 1.16, 1.1, 1, 0.7, 0.64][weekday(day)];
    const spike = r() < 0.018 ? 1.9 + r() : 1;
    const full = Math.max(3, Math.round((9 + 30 * age ** 1.5) * week * spike * noise(0.24)));
    const allHours = split(full, HOURS.map((h) => h * noise(0.35)));
    const hours = allHours.map((v, i) => (i <= upto ? v : 0));
    const sessions = sum(hours);
    const bounces = Math.min(sessions, Math.round(sessions * (0.44 - 0.08 * age) * noise(0.2)));
    const engaged = sessions - bounces;
    const pageviews = sessions + Math.round(engaged * 2.3 * noise(0.16));
    const views = split(pageviews, PAGES.map((p) => Math.max(0.05, p.weight * (1 + p.rise * (age - 0.5))) * noise(0.45)));
    const shares = (keys: ReadonlyArray<readonly [string, string, number]>, drift: Record<string, number> = {}) => split(sessions, keys.map(([k, , w]) => w * (1 + (drift[k] ?? 0) * (age - 0.5)) * noise(0.3)));
    const sources = shares(KEYS.sources, { social: 0.5, direct: -0.2 });
    const devices = shares(KEYS.devices, { phone: 0.2 });
    const perDevice = (rows: ReadonlyArray<readonly [string, string, readonly number[]]>) =>
        devices.reduce<number[]>((total, count, d) => split(count, rows.map((row) => row[2][d])).map((v, i) => v + (total[i] ?? 0)), []);
    const referrers = KEYS.sources.reduce<number[]>((total, [source], i) => {
        const part = split(sources[i], KEYS.referrers.map(([, , from, w]) => (from === source ? w : 0)));
        return KEYS.referrers.map((_, j) => (total[j] ?? 0) + (KEYS.referrers[j][2] === source ? part[j] : 0));
    }, []);
    const events = TRACKED.map((e) => Math.round(sessions * RATES[e.id] * noise(0.55)));
    const at = (name: string) => TRACKED.findIndex((e) => e.id === name);
    events[at('contact-sent')] = Math.min(events[at('contact-sent')], events[at('contact-start')]);
    // A session counts once however often it acts, so these can never exceed the sessions or the actions.
    const viewsOf = (section: SectionKey) => sum(views.filter((_, i) => PAGES[i].detail && PAGES[i].section === section));
    const projectSessions = Math.min(sessions, viewsOf('projects'), Math.round(sessions * 0.34 * noise(0.22)));
    const researchSessions = Math.min(sessions, viewsOf('research'), Math.round(sessions * 0.13 * noise(0.3)));
    const contactSessions = Math.min(sessions, Math.round(sum(TRACKED.map((e, i) => (e.contactAction ? events[i] : 0))) * 0.88));
    const lean = (total: number, weights: number[]) => split(total, devices.map((n, i) => n * weights[i]));
    const reach = (total: number, weights: number[]) => draw(total, devices.map((n, i) => n * weights[i]), devices, r);
    const identified = Math.min(sessions, Math.round(sessions * 0.93 * noise(0.04)));
    const out: Day = {
        sessions, identified, bounces, hours, views, events, sources, referrers, devices,
        projectSessions, researchSessions, contactSessions,
        visitors: Math.min(identified, Math.round(identified * 0.86 * noise(0.06))),
        seconds: Math.round((bounces * 9 + engaged * 168) * noise(0.14)),
        pageVisitors: views.map((v) => Math.round(v * 0.81)),
        countries: shares(KEYS.countries, { CM: -0.15, AE: 0.6 }),
        browsers: perDevice(KEYS.browsers),
        systems: perDevice(KEYS.systems),
        devicePages: lean(pageviews, [0.86, 1.2, 1.05]),
        deviceProjects: reach(projectSessions, [0.8, 1.32, 1]),
        deviceResearch: reach(researchSessions, [0.75, 1.4, 1]),
        deviceContact: reach(contactSessions, [0.78, 1.32, 1]),
    };
    cache.set(id, out);
    return out;
}

/** A day on which measurement ran and nobody came. */
function nobody(): Day {
    const zeros = (n: number) => Array<number>(n).fill(0);
    return {
        sessions: 0, identified: 0, visitors: 0, bounces: 0, seconds: 0, hours: zeros(24),
        projectSessions: 0, researchSessions: 0, contactSessions: 0,
        views: zeros(PAGES.length), pageVisitors: zeros(PAGES.length), events: zeros(TRACKED.length),
        sources: zeros(KEYS.sources.length), referrers: zeros(KEYS.referrers.length), countries: zeros(KEYS.countries.length),
        browsers: zeros(KEYS.browsers.length), systems: zeros(KEYS.systems.length),
        devices: zeros(3), devicePages: zeros(3), deviceProjects: zeros(3), deviceResearch: zeros(3), deviceContact: zeros(3),
    };
}

/* ---------- A report ---------- */

/** Browsers seen on several days are one: the longer the period, the more they overlap. */
const unique = (visitors: number, days: number) => Math.round(visitors * (0.62 + 0.38 * Math.max(1, days) ** -0.25));

type Kept = { visitors: boolean; seconds: boolean; shown: boolean[] };

function totalsOf(days: Day[], kept: Kept): Totals {
    const of = (field: 'sessions' | 'identified' | 'visitors' | 'bounces' | 'seconds' | 'projectSessions' | 'researchSessions' | 'contactSessions') => sum(days.map((d) => d[field]));
    return {
        estimatedVisitors: kept.visitors ? unique(of('visitors'), days.length) : null,
        sessions: of('sessions'), identifiedSessions: of('identified'), bounces: of('bounces'),
        visibleSeconds: kept.seconds ? of('seconds') : null,
        projectSessions: of('projectSessions'), researchSessions: of('researchSessions'), contactSessions: of('contactSessions'),
        pageviews: sum(days.map((d) => sum(d.views))),
        interactions: sum(days.map((d) => sum(d.events.filter((_, i) => kept.shown[i])))),
    };
}

/** Which days, counted from the start of a period, make up each point of the series. */
function buckets(range: Range) {
    const n = lengthOf(range), grain = granularityOf(range);
    if (grain === 'day') return Array.from({ length: n }, (_, i) => ({ from: i, to: i, label: shortDate(addDays(range.from, i)) }));
    const out: { from: number; to: number; label: string }[] = [];
    for (let i = 0; i < n; ) {
        const start = addDays(range.from, i);
        let j = i + 1;
        if (grain === 'week') j = Math.min(n, i + 7);
        else while (j < n && addDays(range.from, j).slice(0, 7) === start.slice(0, 7)) j++;
        out.push({ from: i, to: j - 1, label: grain === 'week' ? `Week of ${shortDate(start)}` : monthLabel(start) });
        i = j;
    }
    return out;
}

/** One point per hour: the day's figures shared out in proportion to its sessions. */
function hourly(day: Day | null, date: string, upto: number, kept: Kept): Point[] {
    const label = (h: number) => `${String(h).padStart(2, '0')}:00`;
    if (!day) return Array.from({ length: upto + 1 }, (_, h) => ({ start: date, label: label(h), totals: null }));
    const whole = totalsOf([day], kept);
    const spread = (n: number) => split(n, day.hours);
    const parts = Object.fromEntries(Object.entries(whole).map(([k, v]) => [k, v === null ? null : spread(v)])) as Record<keyof Totals, number[] | null>;
    return Array.from({ length: upto + 1 }, (_, h) => ({
        start: date, label: label(h),
        totals: { ...(Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, v ? v[h] : null])) as Totals), sessions: day.hours[h] },
    }));
}

function build(range: Range, site: 'a' | 'c', now: Date): Report {
    const today = todayIso(now);
    const start = toDay(earliest(today));
    const since = scenario === 'empty' ? null : scenario === 'new' ? addDays(today, -11) : earliest(today);
    const silentFrom = scenario === 'quiet' ? addDays(today, -35) : null;
    const detailFrom = monthsBefore(today, RETENTION.detailMonths);
    const previousRange = previousOf(range);
    const grain = granularityOf(range);
    // A period ending today stops at this hour; so does the one it is compared with, to be fair.
    const partial = range.to === today;
    const upto = partial ? hourNow(now) : 23;

    /** Null for a day on which nothing was being measured. */
    const collect = (r: Range): (Day | null)[] => Array.from({ length: lengthOf(r) }, (_, i) => {
        const date = addDays(r.from, i);
        if (!since || date < since) return null;
        if (silentFrom && date >= silentFrom) return nobody();
        return dayOf(toDay(date), start, i === lengthOf(r) - 1 ? upto : 23);
    });
    const measured = (list: (Day | null)[]) => list.filter((d): d is Day => d !== null);

    const all = collect(range), allBefore = collect(previousRange);
    const days = measured(all);
    // A comparison needs the whole of the period before: half a period would flatter the change.
    const comparable = !!since && previousRange.from >= since && previousRange.from >= earliest(today);
    const before = comparable ? measured(allBefore) : [];

    const only = TRACKED.map((e) => !e.only || e.only === site);
    const kept = (from: string): Kept => ({ visitors: from >= detailFrom, seconds: scenario !== 'partial', shown: only });

    const totals = totalsOf(days, kept(range.from));
    const previous = comparable ? totalsOf(before, kept(previousRange.from)) : null;

    const points = buckets(range);
    const seriesOf = (list: (Day | null)[], r: Range): Point[] => {
        if (grain === 'hour') return hourly(list[0], r.from, upto, kept(r.from));
        // Labels and positions come from the current period, so that the two lines line up point by point.
        return points.map((b, i) => {
            const own = measured(list.slice(b.from, b.to + 1));
            const at = addDays(r.from, b.from);
            return { start: at, label: points[i].label, totals: own.length ? totalsOf(own, kept(at)) : null };
        });
    };

    const pages: PageStat[] = PAGES.map((p, i) => {
        const views = sum(days.map((d) => d.views[i]));
        const trend = grain === 'hour'
            ? all[0] ? split(views, all[0].hours.slice(0, upto + 1)) : Array<null>(upto + 1).fill(null)
            : points.map((b) => { const own = measured(all.slice(b.from, b.to + 1)); return own.length ? sum(own.map((d) => d.views[i])) : null; });
        return {
            path: p.path, title: p.title, section: p.section, detail: p.detail, views, trend,
            visitors: range.from >= detailFrom ? unique(sum(days.map((d) => d.pageVisitors[i])), days.length) : null,
            averageSeconds: views && scenario !== 'partial' ? Math.round(p.seconds * (0.85 + random(toDay(range.to) + i)() * 0.3)) : null,
            previousViews: comparable ? sum(before.map((d) => d.views[i])) : null,
        };
    });

    type Field = 'sources' | 'referrers' | 'countries' | 'browsers' | 'systems';
    const share = (field: Field): Share[] => (KEYS[field] as ReadonlyArray<readonly [string, string, ...unknown[]]>)
        .map(([key, label], i) => ({ key, label, sessions: sum(days.map((d) => d[field][i])), previous: comparable ? sum(before.map((d) => d[field][i])) : null }));
    const devices: DeviceStat[] = KEYS.devices.map(([key, label], i) => ({
        key, label,
        sessions: sum(days.map((d) => d.devices[i])), previousSessions: comparable ? sum(before.map((d) => d.devices[i])) : null,
        pageviews: sum(days.map((d) => d.devicePages[i])), projectSessions: sum(days.map((d) => d.deviceProjects[i])),
        researchSessions: sum(days.map((d) => d.deviceResearch[i])), contactSessions: sum(days.map((d) => d.deviceContact[i])),
    }));

    const heatmap = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
    all.forEach((d, i) => d?.hours.forEach((v, h) => (heatmap[weekday(toDay(range.from) + i)][h] += v)));

    const gaps: Report['gaps'] = {};
    if (totals.estimatedVisitors === null) gaps.estimatedVisitors = 'retention';
    if (previous && previous.estimatedVisitors === null) gaps.previousVisitors = 'retention';
    if (scenario === 'partial') { gaps.visibleSeconds = 'not-measured'; gaps.countries = 'not-measured'; }

    return {
        range, previousRange, timeZone: ZONE, generatedAt: now.toISOString(), granularity: grain, partial,
        status: !since ? 'never' : range.to < since ? 'before' : totals.sessions ? 'ok' : 'quiet',
        measuredSince: since,
        totals, previous,
        series: seriesOf(all, range), previousSeries: seriesOf(comparable ? allBefore : allBefore.map(() => null), previousRange),
        pages,
        events: TRACKED.map((e, i) => ({ id: e.id, count: sum(days.map((d) => d.events[i])), previous: comparable ? sum(before.map((d) => d.events[i])) : null })).filter((_, i) => only[i]),
        sources: share('sources'), referrers: share('referrers'), countries: scenario === 'partial' ? null : share('countries'),
        devices, browsers: share('browsers'), systems: share('systems'),
        heatmap, gaps,
    };
}

export const demoSource: AnalyticsSource = {
    demo: true,
    // The short wait stands in for the network, so that loading states can be seen and designed.
    report: (range, site) => new Promise((resolve, reject) => setTimeout(() => {
        if (scenario === 'error' && !failed) { failed = true; reject(new Error('Demonstration failure')); }
        else resolve(build(range, site, new Date()));
    }, scenario === 'slow' ? 2500 : 160)),
};
