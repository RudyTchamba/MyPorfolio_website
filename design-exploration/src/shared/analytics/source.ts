/* The single point where figures enter the dashboard, and the period every analytics page shares. */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { rangeFor, todayIso } from './dates';
import { demoSource, getScenario, SCENARIOS, setScenario, type Scenario } from './demo';
import type { AnalyticsSource, Preset, Range, Report } from './types';

/** When the backend exists, this line becomes the API adapter. No screen needs to change. */
export const analytics: AnalyticsSource = demoSource;

/** Prototype only: lets the demonstration be put in each situation the screens must handle. */
export const preview = analytics.demo ? {
    scenarios: SCENARIOS,
    use: () => useSyncExternalStore(subscribe, getScenario),
    set: (next: Scenario) => { setScenario(next); listeners.forEach((l) => l()); },
} : null;

type Period = { preset: Preset; custom: Range; compare: boolean };

let period: Period = { preset: '30d', custom: rangeFor('30d', todayIso()), compare: true };
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => void listeners.delete(l);
};
export const setPeriod = (next: Partial<Period>) => {
    period = { ...period, ...next };
    listeners.forEach((l) => l());
};

export function usePeriod() {
    const value = useSyncExternalStore(subscribe, () => period);
    const range = value.preset === 'custom' ? value.custom : rangeFor(value.preset, todayIso());
    return { ...value, range };
}

/** The previous report stays on screen while the next one is on its way: no blank flash, no jump. */
export function useReport(range: Range, site: 'a' | 'c') {
    const [state, setState] = useState<{ report: Report | null; loading: boolean; error: boolean }>({ report: null, loading: true, error: false });
    const [attempt, setAttempt] = useState(0);
    const situation = useSyncExternalStore(subscribe, getScenario);
    const seen = useRef(situation);
    useEffect(() => {
        let current = true;
        // A different situation is a different site: its predecessor's figures must not stay on screen.
        // Decided now: React runs the update below later, when the ref already holds the new value.
        const same = seen.current === situation;
        seen.current = situation;
        setState((s) => ({ report: same ? s.report : null, loading: true, error: false }));
        analytics.report(range, site).then(
            (report) => current && setState({ report, loading: false, error: false }),
            () => current && setState((s) => ({ ...s, loading: false, error: true })),
        );
        return () => { current = false; };
    }, [range.from, range.to, site, attempt, situation]);
    return { ...state, retry: () => setAttempt((n) => n + 1) };
}
