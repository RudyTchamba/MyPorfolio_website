/* Small reshapings of a report, shared by several screens. */
import { CATEGORIES, eventDef, type CategoryKey } from '../analytics/events';
import { num } from '../analytics/format';
import type { Report, Share } from '../analytics/types';
import { Delta } from './parts';

/** Short names for the columns; the full ones are in the tooltip and the table. */
const SHORT: Record<CategoryKey, string> = { contact: 'Contact', profiles: 'Profiles', outbound: 'Links', content: 'Work', cta: 'Buttons', documents: 'Files', navigation: 'Menus', presentation: 'Display' };

export const categoryGroups = (report: Report) => (Object.keys(CATEGORIES) as CategoryKey[]).map((key) => {
    const own = report.events.filter((e) => eventDef(e.id)!.category === key);
    return { key, label: SHORT[key], now: own.reduce((a, e) => a + e.count, 0), before: own.reduce((a, e) => a + (e.previous ?? 0), 0) };
}).sort((a, b) => b.now - a.now);

export const shareBars = (list: Share[], compare: boolean) => [...list].sort((a, b) => Number(a.key === 'other') - Number(b.key === 'other') || b.sessions - a.sessions).map((s) => ({
    key: s.key, label: s.label, value: s.sessions,
    extra: <Delta now={s.sessions} before={s.previous} compare={compare} />,
    detail: compare && s.previous !== null ? <p><strong>{num(s.previous)}</strong>period before</p> : null,
}));
