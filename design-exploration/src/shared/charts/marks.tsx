/* The smaller forms: ranked bars, paired columns, a part-of-a-whole ring, a week-by-hour grid and a
   sparkline. Each one can be read by pointer and by keyboard. */
import { motion, useReducedMotion } from 'motion/react';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { num, percent } from '../analytics/format';
import { useSize } from './LineChart';

type Tip = { x: number; y: number; body: ReactNode } | null;

/** Where to put a tooltip: above the mark, measured inside the chart's own box. */
const above = (el: Element, body: ReactNode): Tip => {
    const box = el.closest('.viz-box')!.getBoundingClientRect(), mark = el.getBoundingClientRect();
    return { x: mark.left - box.left + mark.width / 2, y: mark.top - box.top, body };
};
const Tooltip = ({ tip }: { tip: Tip }) => (tip ? <div className="viz-tip viz-tip-above" role="status" style={{ left: `clamp(84px, ${tip.x}px, calc(100% - 84px))`, top: tip.y }}>{tip.body}</div> : null);
const hover = (set: (t: Tip) => void, body: ReactNode) => ({
    tabIndex: 0,
    onPointerEnter: (e: { currentTarget: Element }) => set(above(e.currentTarget, body)),
    onFocus: (e: { currentTarget: Element }) => set(above(e.currentTarget, body)),
    onPointerLeave: () => set(null),
    onBlur: () => set(null),
});

export type Bar = { key: string; label: string; value: number; extra?: ReactNode; detail?: ReactNode };

/** Largest first, one colour: length alone carries the comparison. */
export function RankBars({ bars, total, unit, format = num }: { bars: Bar[]; total?: number; unit: string; format?: (n: number) => string }) {
    const [tip, setTip] = useState<Tip>(null);
    const max = Math.max(1, ...bars.map((b) => b.value));
    return (
        <div className="viz-box">
            <ul className="viz-bars">
                {bars.map((b) => (
                    <motion.li key={b.key} layout="position" {...hover(setTip, <><span>{b.label}</span><p><strong>{format(b.value)}</strong>{unit}{total ? ` · ${percent(b.value / total, 1)}` : ''}</p>{b.detail}</>)}>
                        <span className="viz-bar-label">{b.label}</span>
                        <span className="viz-bar-value">{format(b.value)}{b.extra}</span>
                        <span className="viz-track"><i style={{ '--w': b.value / max } as CSSProperties} /></span>
                    </motion.li>
                ))}
            </ul>
            <Tooltip tip={tip} />
        </div>
    );
}

export type Pair = { key: string; label: string; now: number; before: number };

/** Now beside before, group by group. */
export function PairColumns({ groups, compare, unit }: { groups: Pair[]; compare: boolean; unit: string }) {
    const [tip, setTip] = useState<Tip>(null);
    const max = Math.max(1, ...groups.flatMap((g) => [g.now, compare ? g.before : 0]));
    return (
        <div className="viz-box">
            <ul className="viz-columns">
                {groups.map((g) => (
                    <li key={g.key} {...hover(setTip, <><span>{g.label}</span><p><i className="viz-key" /><strong>{num(g.now)}</strong>{unit}</p>{compare ? <p><i className="viz-key viz-key-before" /><strong>{num(g.before)}</strong>period before</p> : null}</>)}>
                        <span className="viz-column-plot">
                            <i style={{ '--h': g.now / max } as CSSProperties}><b>{num(g.now)}</b></i>
                            {compare ? <i className="viz-column-before" style={{ '--h': g.before / max } as CSSProperties} /> : null}
                        </span>
                        <span className="viz-column-label">{g.label}</span>
                    </li>
                ))}
            </ul>
            <Tooltip tip={tip} />
        </div>
    );
}

export type Part = { key: string; label: string; value: number };

/** One whole split into a few parts. The legend is also the control that leaves a part out. */
export function Donut({ parts, unit }: { parts: Part[]; unit: string }) {
    const reduced = useReducedMotion();
    const [hidden, setHidden] = useState<string[]>([]);
    const [active, setActive] = useState<string | null>(null);
    const shown = parts.filter((p) => !hidden.includes(p.key));
    const total = shown.reduce((a, p) => a + p.value, 0);
    const focus = shown.find((p) => p.key === active);
    const R = 46, C = 2 * Math.PI * R, gap = shown.length > 1 ? 2.2 : 0;
    let offset = 0;
    return (
        <div className="viz-donut">
            <div className="viz-ring">
                <svg viewBox="0 0 120 120" role="img" aria-label={parts.map((p) => `${p.label}: ${num(p.value)}`).join(', ')}>
                    {parts.map((p, i) => {
                        const length = hidden.includes(p.key) || !total ? 0 : (p.value / total) * C;
                        const start = offset;
                        offset += length;
                        return (
                            <motion.circle
                                key={p.key} cx="60" cy="60" r={R} fill="none" strokeWidth={active === p.key ? 17 : 13} stroke={`var(--viz-${i + 1})`} transform="rotate(-90 60 60)"
                                initial={reduced ? false : { strokeDasharray: `0 ${C}`, strokeDashoffset: 0 }}
                                animate={{ strokeDasharray: `${Math.max(0, length - gap)} ${C - Math.max(0, length - gap)}`, strokeDashoffset: -start }}
                                transition={{ duration: reduced ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
                                onPointerEnter={() => setActive(p.key)} onPointerLeave={() => setActive(null)}
                            />
                        );
                    })}
                </svg>
                <p><strong>{focus ? percent(focus.value / total) : num(total)}</strong><span>{focus ? focus.label : unit}</span></p>
            </div>
            <ul>
                {parts.map((p, i) => {
                    const off = hidden.includes(p.key);
                    return (
                        <li key={p.key}>
                            <button
                                type="button" aria-pressed={!off} data-off={off}
                                // The last part cannot be hidden: an empty ring says nothing.
                                onClick={() => setHidden(off ? hidden.filter((k) => k !== p.key) : shown.length > 1 ? [...hidden, p.key] : hidden)}
                                onPointerEnter={() => setActive(p.key)} onPointerLeave={() => setActive(null)} onFocus={() => setActive(p.key)} onBlur={() => setActive(null)}
                            >
                                <i style={{ background: `var(--viz-${i + 1})` }} /><span>{p.label}</span><strong>{num(p.value)}</strong><em>{off || !total ? '—' : percent(p.value / total)}</em>
                            </button>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const hourLabel = (h: number) => `${String(h).padStart(2, '0')}:00`;

/** When visits happen. One hue, darker for more. Narrow screens get three-hour blocks. */
export function Heatmap({ cells }: { cells: number[][] }) {
    const [ref, { width }] = useSize<HTMLDivElement>();
    const [tip, setTip] = useState<Tip>(null);
    const step = width && width < 620 ? 3 : 1;
    const rows = cells.map((row) => Array.from({ length: 24 / step }, (_, i) => row.slice(i * step, (i + 1) * step).reduce((a, b) => a + b, 0)));
    const max = Math.max(1, ...rows.flat());
    return (
        <div className="viz-box" ref={ref}>
            <table className="viz-heat" style={{ '--cols': 24 / step } as CSSProperties}>
                <caption className="adm-sr">Sessions by day of the week and hour</caption>
                <thead>
                    <tr><th><span className="adm-sr">Day</span></th>{rows[0].map((_, i) => <th key={i} scope="col"><span className={(i * step) % 6 ? 'adm-sr' : ''}>{String(i * step).padStart(2, '0')}</span></th>)}</tr>
                </thead>
                <tbody>
                    {rows.map((row, d) => (
                        <tr key={DAYS[d]}>
                            <th scope="row">{DAYS[d]}</th>
                            {row.map((v, i) => {
                                const span = `${hourLabel(i * step)}–${hourLabel((i + 1) * step)}`;
                                return (
                                    <td key={i} style={{ '--v': v / max } as CSSProperties} data-zero={!v} {...hover(setTip, <><span>{DAYS[d]} {span}</span><p><strong>{num(v)}</strong>{v === 1 ? 'session' : 'sessions'}</p></>)}>
                                        <span className="adm-sr">{num(v)} sessions, {DAYS[d]} {span}</span>
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
            <p className="viz-scale">Fewer<i style={{ '--v': 0.08 } as CSSProperties} /><i style={{ '--v': 0.35 } as CSSProperties} /><i style={{ '--v': 0.65 } as CSSProperties} /><i style={{ '--v': 1 } as CSSProperties} />More</p>
            <Tooltip tip={tip} />
        </div>
    );
}

/** The shape of a trend, without an axis: always beside the figure it belongs to. */
export function Spark({ values, width = 96, height = 28 }: { values: number[]; width?: number; height?: number }) {
    if (!values.length) return null;
    const max = Math.max(1, ...values), min = Math.min(...values);
    const span = max - min || 1;
    const points = values.map((v, i) => `${((values.length > 1 ? i / (values.length - 1) : 0.5) * (width - 4) + 2).toFixed(1)},${(height - 3 - ((v - min) / span) * (height - 6)).toFixed(1)}`);
    return (
        <svg className="viz-spark" viewBox={`0 0 ${width} ${height}`} width={width} height={height} preserveAspectRatio="none" aria-hidden focusable="false">
            <polyline points={points.join(' ')} />
        </svg>
    );
}
