import { useSyncExternalStore } from 'react';
import { achievements, allProjects, certifications, community, education, experience, meta, navItems, organisations, periodOf, researchEntries, skills, type Organisation, type Research } from './content';

/**
 * In-memory data for the dashboard prototype. It starts from the real content, lives until the page
 * is reloaded and never touches the application's database.
 */
export type Entry = {
    id: string; title: string; summary: string; meta: string; tags: string[]; draft: boolean; updated: number | null;
    /** Research entries carry their whole record; the public research pages read it from here. */
    research?: Research;
};
export type Block = { id: string; label: string; visible: boolean };
export type Toast = { id: number; text: string; undo?: () => void };
export const SINGULAR: Record<CollectionKey, string> = { projects: 'project', research: 'research entry', publications: 'publication', certifications: 'certification', experience: 'position', education: 'qualification', achievements: 'achievement', skills: 'skill group' };
export type CollectionKey = 'projects' | 'research' | 'publications' | 'certifications' | 'experience' | 'education' | 'achievements' | 'skills';

type State = { collections: Record<CollectionKey, Entry[]>; organisations: Organisation[]; blocks: Block[]; activity: { text: string; at: number }[]; toasts: Toast[] };

const entry = (id: string, title: string, summary: string, meta: string, tags: string[], draft: boolean): Entry => ({ id, title, summary, meta, tags, draft, updated: null });
const slug = (text: string) => text.toLowerCase().replace(/\W+/g, '-');
export const researchEntry = (r: Research): Entry => ({
    ...entry(r.slug, r.title, r.summary, `${r.nature} · ${r.status} · ${periodOf(r)}`, r.tools, r.draft), research: r,
});

let state: State = {
    collections: {
        projects: allProjects.map((p) => entry(p.slug, p.title, p.summary, meta(p), p.skills, p.draft)),
        research: researchEntries.map(researchEntry),
        publications: [],
        certifications: certifications.map((c) => entry(c.id, c.title, c.issuer || 'Issuer to add', c.date || c.kind, [c.topic], false)),
        experience: experience.map((x) => entry(x.id, `${x.role}, ${x.org}`, x.short, periodOf(x), x.tools, false)),
        education: education.map((x) => entry(x.id, x.degree, x.institution, `${periodOf(x)} · ${x.ongoing ? 'Ongoing' : 'Completed'}`, [], false)),
        achievements: [
            ...achievements.map((a) => entry(slug(a.title), a.title, a.detail, `Award · ${a.date}`, [], false)),
            ...community.map((c) => entry(slug(`${c.role} ${c.what}`).slice(0, 48), c.role, c.what, ['Event', c.when].filter(Boolean).join(' · '), [], false)),
        ],
        skills: skills.map((g) => entry(g.group.toLowerCase(), g.group, g.items.join(', '), `${g.items.length} skills`, g.items, false)),
    },
    organisations,
    blocks: navItems.filter((i) => i.key !== 'home').map((i) => ({ id: i.key, label: i.label, visible: true })),
    activity: [],
    toasts: [],
};

const listeners = new Set<() => void>();
const set = (next: Partial<State>) => {
    state = { ...state, ...next };
    listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => void listeners.delete(l);
};

export const useStore = () => useSyncExternalStore(subscribe, () => state);

let serial = 0;
export function toast(text: string, undo?: () => void) {
    const id = ++serial;
    set({ toasts: [...state.toasts, { id, text, undo }] });
    setTimeout(() => dismiss(id), 6000);
}
export const dismiss = (id: number) => set({ toasts: state.toasts.filter((t) => t.id !== id) });

const log = (text: string) => set({ activity: [{ text, at: Date.now() }, ...state.activity].slice(0, 8) });
const put = (key: CollectionKey, items: Entry[]) => set({ collections: { ...state.collections, [key]: items } });

export function save(key: CollectionKey, item: Entry) {
    const items = state.collections[key];
    const stamped = { ...item, updated: Date.now() };
    put(key, items.some((x) => x.id === item.id) ? items.map((x) => (x.id === item.id ? stamped : x)) : [stamped, ...items]);
    log(`Saved “${item.title}”`);
}

export function setDraft(key: CollectionKey, ids: string[], draft: boolean) {
    const before = state.collections[key];
    put(key, before.map((x) => (ids.includes(x.id) ? { ...x, draft, updated: Date.now() } : x)));
    const name = ids.length === 1 ? `“${before.find((x) => x.id === ids[0])?.title}”` : `${ids.length} entries`;
    const text = `${draft ? 'Unpublished' : 'Published'} ${name}`;
    log(text);
    toast(text, () => put(key, before));
}

export function remove(key: CollectionKey, ids: string[]) {
    const before = state.collections[key];
    put(key, before.filter((x) => !ids.includes(x.id)));
    const text = ids.length === 1 ? `Deleted “${before.find((x) => x.id === ids[0])?.title}”` : `Deleted ${ids.length} entries`;
    log(text);
    toast(text, () => put(key, before));
}

export const setBlocks = (blocks: Block[]) => set({ blocks });

export function addOrganisation(org: Organisation) {
    set({ organisations: [...state.organisations, org] });
    log(`Added “${org.name}”`);
}
