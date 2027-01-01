/* Calendar arithmetic on `YYYY-MM-DD` strings. Which day and hour it is now is read in `ZONE`, whatever
   the browser's own setting; adding and subtracting days is then done at UTC noon, where nothing moves. */
import { ZONE, type Granularity, type Preset, type Range } from './types';

const DAY = 86_400_000;
export const toDay = (iso: string) => Math.floor(Date.parse(`${iso}T12:00:00Z`) / DAY);
export const fromDay = (day: number) => new Date(day * DAY + DAY / 2).toISOString().slice(0, 10);
export const addDays = (iso: string, n: number) => fromDay(toDay(iso) + n);
export const lengthOf = (r: Range) => toDay(r.to) - toDay(r.from) + 1;
/** 0 for Monday. */
export const weekday = (day: number) => (day + 3) % 7;

const inZone = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
const partsOf = (now: Date) => Object.fromEntries(inZone.formatToParts(now).map((p) => [p.type, p.value]));
export const todayIso = (now = new Date()) => {
    const p = partsOf(now);
    return `${p.year}-${p.month}-${p.day}`;
};
/** 0 to 23. */
export const hourNow = (now = new Date()) => Number(partsOf(now).hour);
export const clock = (at: number | Date) => new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' }).format(at);

/** The same day of the month `n` months earlier, or the last day of that month when it is shorter. */
export function monthsBefore(iso: string, n: number) {
    const [y, m, d] = iso.split('-').map(Number);
    const last = new Date(Date.UTC(y, m - n, 0)).getUTCDate();
    return new Date(Date.UTC(y, m - 1 - n, Math.min(d, last), 12)).toISOString().slice(0, 10);
}

/** Proposed retention: detailed events 13 months, aggregated figures 24 months. */
export const RETENTION = { detailMonths: 13, aggregateMonths: 24 };

/** How far back figures exist: as long as aggregated figures are kept. */
export const earliest = (today: string) => addDays(monthsBefore(today, RETENTION.aggregateMonths), 1);

export function rangeFor(preset: Exclude<Preset, 'custom'>, today: string): Range {
    const days = { today: 1, '7d': 7, '30d': 30, '90d': 90, '12m': 365 }[preset];
    return { from: addDays(today, 1 - days), to: today };
}

/** The same number of days, immediately before. */
export const previousOf = (r: Range): Range => ({ from: addDays(r.from, -lengthOf(r)), to: addDays(r.from, -1) });

export const granularityOf = (r: Range): Granularity => {
    const n = lengthOf(r);
    return n === 1 ? 'hour' : n <= 92 ? 'day' : n <= 200 ? 'week' : 'month';
};

const fmt = (iso: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options }).format(new Date(`${iso}T12:00:00Z`));
export const shortDate = (iso: string) => fmt(iso, { day: 'numeric', month: 'short' });
export const monthLabel = (iso: string) => fmt(iso, { month: 'short', year: '2-digit' });
export const longDate = (iso: string) => fmt(iso, { day: 'numeric', month: 'short', year: 'numeric' });
export const rangeLabel = (r: Range) => (r.from === r.to ? longDate(r.from) : `${r.from.slice(0, 4) === r.to.slice(0, 4) ? shortDate(r.from) : longDate(r.from)} – ${longDate(r.to)}`);
