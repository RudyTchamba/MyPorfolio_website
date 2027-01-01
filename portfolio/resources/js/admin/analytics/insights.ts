/**
 * What stands out in a period. No model writes these: each sentence is a fixed rule, applied to the
 * report, that says nothing unless its threshold is met. It reads the contract only, so it works on real
 * figures as it does on demonstration ones.
 */
import { CATEGORIES, eventDef, type CategoryKey } from './events';
import { change, duration, num, percent } from './format';
import type { DeviceStat, PageStat, Report, SectionKey } from './types';

export type Kind = 'positive' | 'attention' | 'content' | 'audience';
export type Insight = {
    id: string;
    kind: Kind;
    title: string;
    /** The figures the sentence rests on. */
    evidence: string;
    /** Only where there is something concrete to check. Never a cause. */
    suggestion?: string;
    to?: 'traffic' | 'page-views' | 'interactions' | 'audience';
};

export const THRESHOLDS = {
    /** Below this many sessions, a period says too little to be read. */
    sessions: 30,
    /** A change in overall traffic worth mentioning. */
    traffic: 0.1,
    /** A change in a page or in contact actions worth mentioning… */
    change: 0.15,
    /** …provided it is also this many more or fewer… */
    difference: 10,
    /** …from at least this many before. */
    base: 20,
    /** A difference between two rates, in percentage points. */
    points: 8,
    /** A share large enough to be called leading. */
    share: 0.25,
    /** Two shares closer than this are reported together. */
    tie: 0.03,
    /** Of so many contact forms started, fewer than this share accepted is worth a look. */
    completion: 0.5,
    /** A project page opened by fewer than this share of sessions is rarely seen. */
    rarely: 0.01,
};
const LIMIT = 4;

const SECTION: Record<SectionKey, string> = {
    home: 'Home', about: 'About', projects: 'Projects', research: 'Research', experience: 'Experience', education: 'Education',
    certifications: 'Certifications', achievements: 'Achievements', contact: 'Contact', other: 'Other pages',
};

const signed = (now: number, before: number) => `${now >= before ? '+' : '−'}${percent(Math.abs(change(now, before) ?? 0))}`;
const versus = (now: number, before: number, unit: string) => `${num(now)} ${unit}, ${num(before)} the period before (${signed(now, before)}).`;
const of = (part: number, whole: number) => `${percent(part / whole)} (${num(part)} of ${num(whole)})`;

/** A change large enough, on a base large enough, to mean something. */
const moved = (now: number, before: number | null, threshold = THRESHOLDS.change, base = THRESHOLDS.base) =>
    before !== null && before >= base && Math.abs(now - before) >= THRESHOLDS.difference && Math.abs(now - before) / before >= threshold;

export function insights(report: Report, compare: boolean): { enough: boolean; items: Insight[] } {
    const { totals, pages, events } = report;
    if (report.status !== 'ok' || totals.sessions < THRESHOLDS.sessions) return { enough: false, items: [] };
    const previous = compare ? report.previous : null;
    const items: Insight[] = [];
    const add = (item: Insight) => items.push(item);
    const count = (id: string) => events.find((e) => e.id === id)?.count ?? 0;
    const views = (list: PageStat[]) => list.reduce((a, p) => a + p.views, 0);

    /* ----- Trends: only when there is something to compare with ----- */
    if (previous) {
        if (moved(totals.sessions, previous.sessions, THRESHOLDS.traffic)) {
            const up = totals.sessions > previous.sessions;
            add({ id: 'traffic', kind: up ? 'positive' : 'attention', title: up ? 'Visits are up' : 'Visits are down', evidence: versus(totals.sessions, previous.sessions, 'sessions'), to: 'traffic' });
        }
        const movers = pages.filter((p) => p.path !== '/' && moved(p.views, p.previousViews))
            .sort((a, b) => Math.abs(change(b.views, b.previousViews)!) - Math.abs(change(a.views, a.previousViews)!));
        for (const p of movers.filter((p) => p.views > p.previousViews!).slice(0, 2)) add({ id: `up:${p.path}`, kind: 'positive', title: `${p.title} is viewed more`, evidence: versus(p.views, p.previousViews!, 'views'), to: 'page-views' });
        for (const p of movers.filter((p) => p.views < p.previousViews!).slice(0, 2)) add({ id: `down:${p.path}`, kind: 'attention', title: `${p.title} is viewed less`, evidence: versus(p.views, p.previousViews!, 'views'), to: 'page-views' });
        const research = pages.filter((p) => p.section === 'research');
        const researchBefore = research.reduce((a, p) => a + (p.previousViews ?? 0), 0);
        if (moved(views(research), researchBefore) && views(research) > researchBefore) add({ id: 'research-up', kind: 'positive', title: 'Research pages are viewed more', evidence: versus(views(research), researchBefore, 'views across all research pages'), to: 'page-views' });
        if (moved(totals.contactSessions, previous.contactSessions, THRESHOLDS.change, 10)) {
            const up = totals.contactSessions > previous.contactSessions;
            add({ id: 'contact', kind: up ? 'positive' : 'attention', title: up ? 'More visits tried to reach you' : 'Fewer visits tried to reach you', evidence: versus(totals.contactSessions, previous.contactSessions, 'sessions with a contact action'), to: 'interactions' });
        }
    }

    /* ----- Things to look at, with or without a comparison ----- */
    if (totals.sessions >= 100 && totals.contactSessions === 0) add({ id: 'no-contact', kind: 'attention', title: 'No visit led to a contact action', evidence: `${num(totals.sessions)} sessions, none with a contact click or an accepted form.`, suggestion: 'Check that the contact buttons work and are easy to find.', to: 'interactions' });
    const started = count('contact-start'), accepted = count('contact-sent');
    if (started >= THRESHOLDS.difference && accepted / started < THRESHOLDS.completion) add({ id: 'form', kind: 'attention', title: 'Many contact forms are not completed', evidence: `${num(started)} started, ${num(accepted)} accepted.`, suggestion: 'Try the form yourself, on a phone too.', to: 'interactions' });
    const device = (key: DeviceStat['key']) => report.devices.find((d) => d.key === key)!;
    const phone = device('phone'), desktop = device('desktop');
    if (phone.sessions >= THRESHOLDS.sessions && desktop.sessions >= THRESHOLDS.sessions) {
        const gaps = [
            { id: 'projects', field: 'projectSessions' as const, title: 'Phone visitors open projects less often', suggestion: 'Check how project links read on a small screen.' },
            { id: 'contact', field: 'contactSessions' as const, title: 'Phone visitors try to reach you less often', suggestion: 'Check the contact buttons on a small screen.' },
        ];
        for (const g of gaps) {
            const a = phone[g.field] / phone.sessions, b = desktop[g.field] / desktop.sessions;
            if ((b - a) * 100 >= THRESHOLDS.points) add({ id: `phone-${g.id}`, kind: 'attention', title: g.title, evidence: `${percent(a)} of phone sessions, ${percent(b)} on a computer.`, suggestion: g.suggestion, to: 'audience' });
        }
    }
    const unseen = pages.filter((p) => p.detail && p.section === 'projects' && p.views < totals.sessions * THRESHOLDS.rarely).sort((a, b) => a.views - b.views);
    if (totals.sessions >= 100 && unseen.length) add({ id: 'rarely', kind: 'attention', title: unseen.length === 1 ? 'One project page is rarely opened' : `${unseen.length} project pages are rarely opened`, evidence: `${unseen.slice(0, 2).map((p) => `${p.title} (${num(p.views)})`).join(', ')}: under ${percent(THRESHOLDS.rarely)} of sessions.`, suggestion: `Worth checking that ${unseen.length === 1 ? 'it' : 'they'} can be found from the Projects page.`, to: 'page-views' });

    /* ----- What is looked at ----- */
    const sections = [...new Set(pages.map((p) => p.section))].filter((s) => s !== 'home')
        .map((key) => ({ key, views: views(pages.filter((p) => p.section === key)) })).sort((a, b) => b.views - a.views);
    const allViews = views(pages);
    if (sections[0]?.views / allViews >= THRESHOLDS.share) add({ id: 'section', kind: 'content', title: `The ${SECTION[sections[0].key]} section draws the most views after the home page`, evidence: `${of(sections[0].views, allViews)} page views, the section page and its entries together.`, to: 'page-views' });
    const projects = pages.filter((p) => p.detail && p.section === 'projects').sort((a, b) => b.views - a.views);
    if (projects[0]?.views >= THRESHOLDS.base) add({ id: 'top-project', kind: 'content', title: `${projects[0].title} is the most viewed project`, evidence: `${of(projects[0].views, views(projects))} views of project pages.`, to: 'page-views' });
    if (totals.researchSessions >= THRESHOLDS.difference) add({ id: 'research-reach', kind: 'content', title: `Research is opened in ${percent(totals.researchSessions / totals.sessions)} of sessions`, evidence: `${num(totals.researchSessions)} of ${num(totals.sessions)} sessions opened a research page.`, to: 'page-views' });
    const longest = pages.filter((p) => p.detail && p.views >= THRESHOLDS.base && p.averageSeconds !== null).sort((a, b) => b.averageSeconds! - a.averageSeconds!)[0];
    if (longest) add({ id: 'longest', kind: 'content', title: `${longest.title} stays on screen longest`, evidence: `${duration(longest.averageSeconds!)} of visible time per view, over ${num(longest.views)} views. An estimate, not proof of reading.`, to: 'page-views' });

    /* ----- Who comes, how, and what they do ----- */
    const sources = report.sources.filter((s) => s.key !== 'other').sort((a, b) => b.sessions - a.sessions);
    if (sources[0]?.sessions / totals.sessions >= THRESHOLDS.share) {
        const close = sources[1] && (sources[0].sessions - sources[1].sessions) / totals.sessions < THRESHOLDS.tie;
        add({
            id: 'source', kind: 'audience', to: 'audience',
            title: close ? `${sources[0].label} and ${sources[1].label.toLowerCase()} bring the most visits` : `${sources[0].label}: the main way in`,
            evidence: close ? `${percent(sources[0].sessions / totals.sessions)} and ${percent(sources[1].sessions / totals.sessions)} of sessions.` : `${of(sources[0].sessions, totals.sessions)} sessions.`,
        });
    }
    const lead = [...report.devices].sort((a, b) => b.sessions - a.sessions)[0];
    if (lead.sessions / totals.sessions >= 0.5) add({ id: 'device', kind: 'audience', title: lead.key === 'phone' ? 'Most visits are made on a phone' : `Most visits are made on a ${lead.label.toLowerCase()}`, evidence: `${of(lead.sessions, totals.sessions)} sessions.`, to: 'audience' });
    const kinds = new Map<CategoryKey, number>();
    for (const e of events) {
        const def = eventDef(e.id);
        // Menus and display controls are how one gets around, not what one came for.
        if (def && def.category !== 'navigation' && def.category !== 'presentation') kinds.set(def.category, (kinds.get(def.category) ?? 0) + e.count);
    }
    const [kind, clicks] = [...kinds].sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
    if (kind && clicks >= THRESHOLDS.base) add({ id: 'action', kind: 'audience', title: `“${CATEGORIES[kind]}” is the most frequent kind of action`, evidence: `${num(clicks)} clicks, menus and display controls left aside.`, to: 'interactions' });
    const referred = report.referrers.reduce((a, r) => a + r.sessions, 0);
    const sites = report.referrers.filter((r) => r.key !== 'others').sort((a, b) => b.sessions - a.sessions);
    if (referred >= THRESHOLDS.sessions && sites[0]?.sessions / referred >= THRESHOLDS.share) {
        const close = sites[1] && (sites[0].sessions - sites[1].sessions) / referred < THRESHOLDS.tie;
        add({ id: 'referrer', kind: 'audience', title: close ? `${sites[0].label} and ${sites[1].label} send the most referred visits` : `${sites[0].label} sends the most referred visits`, evidence: close ? `${percent(sites[0].sessions / referred)} and ${percent(sites[1].sessions / referred)} of visits that came from a site.` : `${of(sites[0].sessions, referred)} visits that came from a site.`, to: 'audience' });
    }

    const taken: Partial<Record<Kind, number>> = {};
    return { enough: true, items: items.filter((i) => (taken[i.kind] = (taken[i.kind] ?? 0) + 1) <= LIMIT) };
}
