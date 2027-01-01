/** Where a period sits on an axis of whole years, as percentages. Dates are "2024" or "2024-03". */
export type Axis = { from: number; years: number };

type Period = { start: string | null; end: string | null };

/** The axis covers every entry; an ongoing one runs to the end of the current year. */
export function axisOf(periods: Period[]): Axis {
    const years = periods.flatMap((p) => [p.start, p.end]).filter(Boolean).map((d) => Number(d!.slice(0, 4)));
    if (periods.some((p) => !p.end)) years.push(new Date().getUTCFullYear());
    const from = Math.min(...years);
    return years.length ? { from, years: Math.max(1, Math.max(...years) - from + 1) } : { from: new Date().getUTCFullYear(), years: 1 };
}

export const yearsOf = (axis: Axis) => Array.from({ length: axis.years }, (_, i) => axis.from + i);

/** A missing end means "still running": the bar reaches the edge. A missing month covers the year. */
export function span({ start, end }: Period, axis: Axis) {
    const at = (value: string, edge: 'start' | 'end') => {
        const [year, month] = value.split('-').map(Number);
        return (year - axis.from) * 12 + (month ? month - (edge === 'start' ? 1 : 0) : edge === 'start' ? 0 : 12);
    };
    const total = axis.years * 12;
    const clamp = (months: number) => (Math.min(total, Math.max(0, months)) / total) * 100;
    const left = clamp(at(start ?? end ?? String(axis.from), 'start'));
    const right = end ? clamp(at(end, 'end')) : 100;
    return { left: `${left}%`, width: `${Math.max(0, right - left)}%` };
}
