/*
 * Audience measurement in the visitor's browser. Until the server says collection is enabled AND the visitor
 * agreed, this does nothing: no listener, no identifier, nothing stored, no request. Global Privacy Control
 * counts as a refusal. The server applies the same rules again (app/Analytics/Ingestion.php).
 */
import { router } from '@inertiajs/react';

export type Flags = { enabled: boolean; visitorDays?: number; choiceDays?: number };
export type Choice = 'granted' | 'refused' | null;

const CHOICE = 'analytics-consent';
const VISITOR = 'analytics-visitor';
const SESSION = 'analytics-session';
const DAY = 86_400_000;
const SESSION_GAP = 30 * 60_000;
const MAX_SECONDS = 1800;

let flags: Flags = { enabled: false };
let stop: (() => void) | null = null;
const listeners = new Set<() => void>();

const read = <T>(key: string): T | null => {
    try {
        return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null;
    } catch {
        return null;
    }
};
const write = (key: string, value: unknown) => {
    try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify(value));
    } catch {
        /* Storage refused by the browser: measurement goes on without memory. */
    }
};

export const privacySignal = () => (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

export function choice(): Choice {
    const saved = read<{ choice: Choice; at: number }>(CHOICE);
    // Until the server has said how long an answer lasts, a saved one is kept: nothing is sent before then.
    const life = flags.choiceDays;
    return saved && (life === undefined || Date.now() - saved.at < life * DAY) ? saved.choice : null;
}

const allowed = () => flags.enabled && !privacySignal() && choice() === 'granted';

let memorySession: { id: string; last: number } | null = null;
let memoryVisitor: { id: string; created: number } | null = null;

function session(): string {
    const now = Date.now();
    const saved = read<{ id: string; last: number }>(SESSION) ?? memorySession;
    memorySession = { id: saved && now - saved.last < SESSION_GAP ? saved.id : crypto.randomUUID(), last: now };
    write(SESSION, memorySession);
    return memorySession.id;
}

function visitor(): string {
    const saved = read<{ id: string; created: number }>(VISITOR) ?? memoryVisitor;
    // Counted from creation, never extended (config/retention.php).
    if (saved && Date.now() - saved.created < (flags.visitorDays ?? 0) * DAY) return saved.id;
    memoryVisitor = { id: crypto.randomUUID(), created: Date.now() };
    write(VISITOR, memoryVisitor);
    return memoryVisitor.id;
}

const identifiers = () => ({ session_id: session(), visitor_id: visitor() });

function forget() {
    memorySession = memoryVisitor = null;
    write(SESSION, null);
    write(VISITOR, null);
}

function send(name: 'page_view' | 'visible_time' | 'interaction', path: string, more: { element?: string; seconds?: number; referrer_host?: string } = {}) {
    if (!allowed()) return;
    const event = { event_id: crypto.randomUUID(), name, occurred_at: new Date().toISOString(), path, ...identifiers(), ...more };
    void fetch('/api/v1/events', {
        method: 'POST',
        keepalive: true,
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ consent: true, events: [event] }),
    }).catch(() => {});
}

/** The host of the site that sent the visitor here; the full address never leaves the browser. */
function referrerHost(): string | undefined {
    try {
        const url = new URL(document.referrer);
        return url.host === location.host ? undefined : url.hostname;
    } catch {
        return undefined;
    }
}

/** What an unmarked link says about itself. */
function linkElement(link: HTMLAnchorElement): string | null {
    if (link.protocol === 'mailto:') return 'email-link';
    if (!/^https?:$/.test(link.protocol) || link.host === location.host) return null;
    const host = link.hostname.replace(/^www\./, '');
    if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) return 'linkedin';
    if (host === 'github.com') return 'github';
    return 'external-link';
}

let path: string | null = null;
let started = false;

/** Records a use of a control. Elements marked `data-track="<id>"` need no call. */
export function track(element: string) {
    if (stop && path) send('interaction', path, { element });
}

/** For the contact form's `_analytics` field, so an accepted message can be counted. Null without consent. */
export function consentPayload(): { session_id: string; visitor_id: string } | null {
    return stop && allowed() ? identifiers() : null;
}

function run(): () => void {
    let visible = 0;
    let since: number | null = document.visibilityState === 'visible' ? performance.now() : null;

    const pause = () => {
        if (since !== null) visible += performance.now() - since;
        since = null;
    };
    const flush = () => {
        pause();
        const seconds = Math.min(MAX_SECONDS, Math.round(visible / 1000));
        if (path && seconds >= 1) send('visible_time', path, { seconds });
        visible = 0;
    };
    const resume = () => {
        since = document.visibilityState === 'visible' ? performance.now() : null;
    };
    const view = () => {
        const next = location.pathname;
        if (next === path) return;
        flush();
        resume();
        started = false;
        path = /^\/admin(\/|$)/.test(next) ? null : next;
        if (path) send('page_view', path, { referrer_host: referrerHost() });
    };

    const clicked = (event: MouseEvent) => {
        if (event.type === 'auxclick' && event.button !== 1) return;
        const target = event.target instanceof Element ? event.target : null;
        const marked = target?.closest<HTMLElement>('[data-track]')?.dataset.track;
        const link = target?.closest<HTMLAnchorElement>('a[href]');
        const element = marked ?? (link ? linkElement(link) : null);
        if (element) track(element);
    };
    const focused = (event: FocusEvent) => {
        if (!started && event.target instanceof Element && event.target.closest('form[data-track-start]')) {
            started = true;
            track('contact-start');
        }
    };
    const visibility = () => (document.visibilityState === 'hidden' ? flush() : resume());

    // Capture phase: a control that stops propagation or navigates at once is still counted.
    document.addEventListener('click', clicked, true);
    document.addEventListener('auxclick', clicked, true);
    document.addEventListener('focusin', focused);
    document.addEventListener('visibilitychange', visibility);
    addEventListener('pagehide', flush);
    const unnavigate = router.on('navigate', view);
    view();

    return () => {
        document.removeEventListener('click', clicked, true);
        document.removeEventListener('auxclick', clicked, true);
        document.removeEventListener('focusin', focused);
        document.removeEventListener('visibilitychange', visibility);
        removeEventListener('pagehide', flush);
        unnavigate();
        path = null;
    };
}

/** Starts or stops to match the server's flags and the visitor's choice. Safe to call repeatedly. */
function apply() {
    if (allowed()) stop ??= run();
    else {
        stop?.();
        stop = null;
        forget();
    }
}

export function configure(next: Flags) {
    flags = next;
    apply();
    // A saved answer may have just turned out to be too old.
    listeners.forEach((l) => l());
}

export function setChoice(next: Choice) {
    write(CHOICE, next ? { choice: next, at: Date.now() } : null);
    apply();
    listeners.forEach((l) => l());
}

export function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
}
