/* A trend over time: one measure, one axis, with the period before drawn behind it. */
import { motion, useReducedMotion } from 'motion/react';
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

type Props = {
    /** What is measured, in words: "Unique visitors". */
    name: string;
    labels: string[];
    /** Null where nothing was measured: the line stops there, and starts again after. */
    values: (number | null)[];
    previous?: (number | null)[] | null;
    previousLabels?: string[];
    format: (n: number) => string;
    height?: number;
    /** The last point is still filling up: drawn dotted and hollow, so that it is not read as a fall. */
    partial?: boolean;
};

export function useSize<T extends HTMLElement>() {
    const ref = useRef<T>(null);
    const [size, setSize] = useState({ width: 0, height: 0 });
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        setSize({ width: el.clientWidth, height: el.clientHeight });
        const watch = new ResizeObserver(([entry]) => setSize({ width: Math.round(entry.contentRect.width), height: Math.round(entry.contentRect.height) }));
        watch.observe(el);
        return () => watch.disconnect();
    }, []);
    return [ref, size] as const;
}

/** Round steps: 0 · 50 · 100 · 150, never 0 · 37 · 74. */
function ticks(max: number) {
    const raw = Math.max(max, 1) / 4;
    const unit = 10 ** Math.floor(Math.log10(raw));
    const step = Math.max(1, [1, 2, 2.5, 5, 10].map((m) => m * unit).find((s) => s >= raw)!);
    const out = [0];
    while (out[out.length - 1] < max) out.push(out[out.length - 1] + step);
    return out.length < 2 ? [0, step] : out;
}

export function LineChart({ name, labels, values, previous, previousLabels, format, height: least = 260, partial = false }: Props) {
    const [ref, size] = useSize<HTMLDivElement>();
    const width = size.width, height = Math.max(least, size.height);
    const reduced = useReducedMotion();
    const [at, setAt] = useState<number | null>(null);
    const n = values.length;
    const known = (list: (number | null)[]) => list.filter((v): v is number => v !== null);
    const scale = ticks(Math.max(...known(values), ...known(previous ?? []), 0));
    const top = scale[scale.length - 1];
    const left = 46, right = 14, head = 12, foot = 26;
    const w = Math.max(width - left - right, 10), h = height - head - foot;
    const x = (i: number) => left + (n > 1 ? (i / (n - 1)) * w : w / 2);
    const y = (v: number) => head + h - (v / top) * h;
    /** The unbroken stretches of a series, as [index, value] pairs. */
    const runs = (list: (number | null)[]) => list.reduce<[number, number][][]>((out, v, i) => {
        if (v === null) return out;
        if (i && list[i - 1] !== null) out[out.length - 1].push([i, v]);
        else out.push([[i, v]]);
        return out;
    }, []);
    const trace = (run: [number, number][]) => run.map(([i, v], k) => `${k ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
    const line = (list: (number | null)[]) => runs(list).map(trace).join('');
    const open = partial && n > 2 && values[n - 1] !== null && values[n - 2] !== null;
    const solid = open ? values.slice(0, -1) : values;
    const area = runs(solid).map((run) => `${trace(run)}L${x(run[run.length - 1][0]).toFixed(1)} ${head + h}L${x(run[0][0]).toFixed(1)} ${head + h}Z`).join('');
    // A stretch of one point has no line to show it, so it gets a dot.
    const lone = runs(values).filter((run) => run.length === 1).map((run) => run[0]);
    const shape = `${n}:${values.map((v) => (v === null ? 0 : 1)).join('')}:${previous?.map((v) => (v === null ? 0 : 1)).join('') ?? ''}`;
    const said = (v: number | null) => (v === null ? 'Not measured' : format(v));
    // As many dates as fit without touching, always including the last.
    const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(w / 84))));
    const marked = labels.map((_, i) => i).filter((i) => (n - 1 - i) % every === 0);
    const clamp = (i: number) => Math.min(n - 1, Math.max(0, i));
    const move = (e: PointerEvent<SVGSVGElement>) => setAt(clamp(Math.round(((e.clientX - e.currentTarget.getBoundingClientRect().left - left) / w) * (n - 1))));
    const key = (e: KeyboardEvent) => {
        const step = { ArrowLeft: -1, ArrowRight: 1, Home: -n, End: n }[e.key];
        if (step) { e.preventDefault(); setAt(clamp((at ?? (step > 0 ? -1 : n)) + step)); }
        if (e.key === 'Escape') setAt(null);
    };
    const shown = at !== null && at < n ? at : null;
    // Same number of points: the line bends into its new shape. A different number: it is drawn again.
    const draw = { initial: reduced ? false : { pathLength: 0, opacity: 0, d: line(solid) }, transition: { duration: reduced ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] as const } };

    return (
        <div className="viz-line" ref={ref} style={{ height: least, flex: `1 0 ${least}px` }}>
            {width ? (
                <svg width={width} height={height} role="img" tabIndex={0} onPointerMove={move} onPointerDown={move} onPointerLeave={(e) => e.pointerType === 'mouse' && setAt(null)} onKeyDown={key} onBlur={() => setAt(null)}
                    aria-label={`${name} over time, ${n} points from ${labels[0]} to ${labels[n - 1]}. Use the arrow keys to read them.`}>
                    {scale.map((t) => (
                        <g key={t}>
                            <line className="viz-grid" x1={left} x2={left + w} y1={y(t)} y2={y(t)} />
                            <text className="viz-tick" x={left - 8} y={y(t) + 4} textAnchor="end">{format(t)}</text>
                        </g>
                    ))}
                    {marked.map((i) => <text key={i} className="viz-tick" x={x(i)} y={height - 6} textAnchor={i === n - 1 ? 'end' : i === 0 ? 'start' : 'middle'}>{labels[i]}</text>)}
                    <g key={shape}>
                        {area ? <motion.path className="viz-area" initial={reduced ? false : { opacity: 0, d: area }} animate={{ opacity: 1, d: area }} transition={{ duration: reduced ? 0 : 0.55 }} /> : null}
                        {previous && known(previous).length ? <motion.path className="viz-before" initial={reduced ? false : { opacity: 0, d: line(previous) }} animate={{ opacity: 1, d: line(previous) }} transition={{ duration: reduced ? 0 : 0.55 }} /> : null}
                        {line(solid) ? <motion.path className="viz-stroke" {...draw} animate={{ pathLength: 1, opacity: 1, d: line(solid) }} /> : null}
                        {open ? <><line className="viz-open" x1={x(n - 2)} y1={y(values[n - 2]!)} x2={x(n - 1)} y2={y(values[n - 1]!)} /><circle className="viz-dot viz-dot-open" cx={x(n - 1)} cy={y(values[n - 1]!)} r={4} /></> : null}
                        {lone.map(([i, v]) => <circle key={i} className="viz-dot" cx={x(i)} cy={y(v)} r={4} />)}
                    </g>
                    {shown !== null ? (
                        <g>
                            <line className="viz-cross" x1={x(shown)} x2={x(shown)} y1={head} y2={head + h} />
                            {previous && previous[shown] !== null ? <circle className="viz-dot viz-dot-before" cx={x(shown)} cy={y(previous[shown]!)} r={4} /> : null}
                            {values[shown] !== null ? <circle className="viz-dot" cx={x(shown)} cy={y(values[shown]!)} r={5} /> : null}
                        </g>
                    ) : null}
                </svg>
            ) : null}
            {shown !== null ? (
                <div className="viz-tip" role="status" style={{ left: x(shown), top: head }} data-side={x(shown) > width * 0.6 ? 'left' : 'right'}>
                    <span>{labels[shown]}{partial && shown === n - 1 ? ' · so far' : ''}</span>
                    <p><i className="viz-key" /><strong>{said(values[shown])}</strong>{name}</p>
                    {previous ? <p><i className="viz-key viz-key-before" /><strong>{said(previous[shown])}</strong>{previousLabels?.[shown] ?? 'Period before'}</p> : null}
                </div>
            ) : null}
        </div>
    );
}
