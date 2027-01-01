/* Where figures enter the dashboard, and the period every analytics screen shares. */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { rangeFor, todayIso } from './dates';
import type { Preset, Range, Report } from './types';

async function fetchReport(range: Range, signal: AbortSignal): Promise<Report> {
    const query = new URLSearchParams({ from: range.from, to: range.to });
    const response = await fetch(`/admin/api/v1/analytics/report?${query}`, { headers: { Accept: 'application/json' }, credentials: 'same-origin', signal });
    // The session has ended: the sign-in page, not an error message.
    if (response.status === 401 || response.status === 419) location.assign('/admin/login');
    if (!response.ok) throw new Error(`Report ${response.status}`);
    return response.json();
}

type Period = { preset: Preset; custom: Range; compare: boolean };

let period: Period | null = null;
const current = () => (period ??= { preset: '30d', custom: rangeFor('30d', todayIso()), compare: true });
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => void listeners.delete(l);
};
export const setPeriod = (next: Partial<Period>) => {
    period = { ...current(), ...next };
    listeners.forEach((l) => l());
};

export function usePeriod() {
    const value = useSyncExternalStore(subscribe, current, current);
    const range = value.preset === 'custom' ? value.custom : rangeFor(value.preset, todayIso());
    return { ...value, range };
}

/** The previous report stays on screen while the next one is on its way: no blank flash, no jump. */
export function useReport(range: Range) {
    const [state, setState] = useState<{ report: Report | null; loading: boolean; error: boolean }>({ report: null, loading: true, error: false });
    const [attempt, setAttempt] = useState(0);
    const { from, to } = range;
    useEffect(() => {
        const request = new AbortController();
        setState((s) => ({ ...s, loading: true, error: false }));
        fetchReport({ from, to }, request.signal).then(
            (report) => setState({ report, loading: false, error: false }),
            () => !request.signal.aborted && setState((s) => ({ ...s, loading: false, error: true })),
        );
        return () => request.abort();
    }, [from, to, attempt]);
    return { ...state, retry: () => setAttempt((n) => n + 1) };
}
