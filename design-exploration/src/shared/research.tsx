import { motion } from 'motion/react';
import { otherOutputs, type Figure, type Organisation, type Output, type Research } from './content';
import { useStore } from './store';
import './research.css';

/**
 * The published research, read from the dashboard's store so that an entry added there appears on the
 * public pages without any change to them.
 */
export function useResearch() {
    const { collections, organisations } = useStore();
    const entries = collections.research
        .filter((e) => !e.draft && e.research)
        .map((e) => ({ ...e.research!, title: e.title, summary: e.summary }));
    const org = (id: string) => organisations.find((o) => o.id === id);
    const where = (r: Research) => r.where.map(org).filter(Boolean) as Organisation[];
    const outputs: (Output & { from?: Research })[] = [
        ...entries.flatMap((r) => r.outputs.map((o) => ({ ...o, from: r }))),
        ...otherOutputs,
    ];
    const at = (id: string) => entries.filter((r) => r.where.includes(id));
    return { entries, organisations, org, where, outputs, at };
}

/** A title written in French is marked as such, and given in English beside it. */
export const Gloss = ({ entry }: { entry: Research }) =>
    entry.gloss ? <p className="gloss"><span>In English</span> {entry.gloss}.</p> : null;

/*
 * Small explanatory drawings. Each one restates facts already in the text; none shows a result.
 */
const rise = (i: number) => ({ initial: { opacity: 0, y: 12 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true }, transition: { delay: 0.08 * i, duration: 0.5 } });

function Costs() {
    const cells = [['Gain', 'good'], ['Loss', 'bad'], ['Gain forgone', 'bad'], ['Loss avoided', 'good']];
    return (
        <figure className="fig fig-costs">
            <div className="fig-grid">
                <span /><b>Would repay</b><b>Would default</b>
                <b>Approve</b>
                {cells.slice(0, 2).map(([t, k], i) => <motion.span key={t} data-kind={k} {...rise(i)}>{t}</motion.span>)}
                <b>Refuse</b>
                {cells.slice(2).map(([t, k], i) => <motion.span key={t} data-kind={k} {...rise(i + 2)}>{t}</motion.span>)}
            </div>
            <figcaption>Illustration of the question: each decision has its own price. Not a result.</figcaption>
        </figure>
    );
}

function Replication() {
    return (
        <figure className="fig fig-steps">
            <ol>{['Scientific paper', 'Implementation', 'Results reproduced', 'Documented, reusable code'].map((t, i) => <motion.li key={t} {...rise(i)}><em>{i + 1}</em>{t}</motion.li>)}</ol>
            <figcaption>The way of working at the laboratory.</figcaption>
        </figure>
    );
}

function Stack() {
    return (
        <figure className="fig fig-stack">
            <ol>{['Machine Learning', 'Network', 'System', 'Security'].map((t, i) => <motion.li key={t} {...rise(i)}>{t}</motion.li>)}</ol>
            <figcaption>The four fields in the team’s name.</figcaption>
        </figure>
    );
}

export function Drawing({ kind }: { kind: Figure }) {
    return kind === 'costs' ? <Costs /> : kind === 'replication' ? <Replication /> : kind === 'stack' ? <Stack /> : null;
}
