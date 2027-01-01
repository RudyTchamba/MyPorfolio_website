/** Where a period sits on an axis of whole years, as percentages. */
export type Axis = { from: number; years: number };

export const WORK_AXIS: Axis = { from: 2023, years: 3 };
export const RESEARCH_AXIS: Axis = { from: 2024, years: 3 };

export const yearsOf = (axis: Axis) => Array.from({ length: axis.years }, (_, i) => axis.from + i);

/** A missing end means "still running": the bar reaches the edge. A missing month covers the year. */
export const span = (start: string, end: string, axis: Axis = WORK_AXIS) => {
    const at = (value: string, edge: 'start' | 'end') => {
        const [year, month] = value.split('-').map(Number);
        return (year - axis.from) * 12 + (month ? month - (edge === 'start' ? 1 : 0) : edge === 'start' ? 0 : 12);
    };
    const total = axis.years * 12;
    const clamp = (months: number) => (Math.min(total, Math.max(0, months)) / total) * 100;
    const left = clamp(at(start, 'start'));
    const right = end ? clamp(at(end, 'end')) : 100;
    return { left: `${left}%`, width: `${Math.max(0, right - left)}%` };
};
