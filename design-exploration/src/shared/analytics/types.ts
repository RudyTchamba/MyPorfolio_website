/**
 * The contract between the dashboard and whatever supplies its figures. Today that is `demo.ts`;
 * later it is an API answering with the same shapes (see docs/10-dashboard-analytics.md).
 *
 * Two rules hold everywhere:
 * - nothing identifies a person: every value is a count over many visits;
 * - `null` means "not known", and is never to be shown or summed as zero.
 */

/** The time zone in which days, weeks and hours are cut. Events are stored in UTC. */
export const ZONE = 'Africa/Douala';

/** Both ends included, as `YYYY-MM-DD` in `ZONE`. */
export type Range = { from: string; to: string };
export type Preset = 'today' | '7d' | '30d' | '90d' | '12m' | 'custom';
export type Granularity = 'hour' | 'day' | 'week' | 'month';

/** Why a figure is `null`. */
export type Gap =
    /** Nothing records it yet. */
    | 'not-measured'
    /** It needs detailed events, and those of that period have been deleted. */
    | 'retention';

export type Totals = {
    /** Distinct anonymous identifiers seen in the period. Browsers, not people. */
    estimatedVisitors: number | null;
    /** Visits: a run of activity that ends after 30 quiet minutes. */
    sessions: number;
    /** Sessions that carried an identifier: the ones behind `estimatedVisitors`. */
    identifiedSessions: number;
    pageviews: number;
    /** Sessions with a single page view and no interaction. */
    bounces: number;
    /** Seconds the site was visible on screen, over all sessions. */
    visibleSeconds: number | null;
    /** Clicks and taps on tracked controls. */
    interactions: number;
    /** Sessions that opened at least one project page. */
    projectSessions: number;
    /** Sessions that opened at least one research page. */
    researchSessions: number;
    /** Sessions with at least one contact action. */
    contactSessions: number;
};

export type Point = {
    start: string;
    label: string;
    /** Null when nothing was being measured at that time: a gap in the line, not a zero. */
    totals: Totals | null;
};

export type SectionKey = 'home' | 'about' | 'projects' | 'research' | 'experience' | 'education' | 'certifications' | 'achievements' | 'contact';

export type PageStat = {
    path: string;
    title: string;
    section: SectionKey;
    /** A single project or research entry, as opposed to a section's own page. */
    detail: boolean;
    views: number;
    /** Distinct identifiers that saw the page. */
    visitors: number | null;
    /** Average visible time per view. */
    averageSeconds: number | null;
    previousViews: number | null;
    /** Views per point of the report's series. */
    trend: (number | null)[];
};

/** An id from the catalogue in `events.ts`, with how many times it happened. */
export type EventCount = { id: string; count: number; previous: number | null };

export type Share = { key: string; label: string; sessions: number; previous: number | null };

export type DeviceStat = {
    key: 'phone' | 'desktop' | 'tablet';
    label: string;
    sessions: number;
    previousSessions: number | null;
    pageviews: number;
    projectSessions: number;
    researchSessions: number;
    contactSessions: number;
};

export type Status =
    /** There is something to show. */
    | 'ok'
    /** No event has ever been recorded. */
    | 'never'
    /** The whole period is older than the measurement. */
    | 'before'
    /** Measurement was running, and recorded no visit in the period. */
    | 'quiet';

export type Report = {
    range: Range;
    previousRange: Range;
    timeZone: typeof ZONE;
    /** When the answer was computed, in UTC. */
    generatedAt: string;
    status: Status;
    /** The first day with recorded events, or null when there is none. */
    measuredSince: string | null;
    granularity: Granularity;
    /** The last point of the series is today, or this hour: still filling up. */
    partial: boolean;
    totals: Totals;
    /** Null when the period before is not wholly measured: then nothing is compared. */
    previous: Totals | null;
    series: Point[];
    /** The same number of points as `series`, for the period just before. */
    previousSeries: Point[];
    pages: PageStat[];
    events: EventCount[];
    sources: Share[];
    referrers: Share[];
    /** Null when countries are not recorded. */
    countries: Share[] | null;
    devices: DeviceStat[];
    browsers: Share[];
    systems: Share[];
    /** Sessions by weekday (Monday first) and hour of the day. */
    heatmap: number[][];
    /** Explains the `null`s in this report. */
    gaps: Partial<Record<'estimatedVisitors' | 'previousVisitors' | 'visibleSeconds' | 'countries', Gap>>;
};

/** The one thing to replace when the backend exists. */
export interface AnalyticsSource {
    /** True while the figures are invented: the dashboard then says so wherever it shows them. */
    readonly demo: boolean;
    /** Rejects when the figures cannot be fetched. */
    report(range: Range, site: 'a' | 'c'): Promise<Report>;
}
