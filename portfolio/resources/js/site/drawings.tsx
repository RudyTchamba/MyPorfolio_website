/*
 * Small explanatory drawings. Each one restates facts already in the text; none shows a result.
 * Which drawing an entry uses is chosen in the dashboard.
 */
import { motion } from 'motion/react';
import { useI18n } from '../lib/i18n';

const rise = (i: number) => ({ initial: { opacity: 0, y: 12 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true }, transition: { delay: 0.08 * i, duration: 0.5 } });

function Costs() {
    const { t } = useI18n();
    const cells = [['gain', 'good'], ['loss', 'bad'], ['forgone', 'bad'], ['avoided', 'good']];
    return (
        <figure className="fig fig-costs">
            <div className="fig-grid">
                <span /><b>{t('fig.repay')}</b><b>{t('fig.default')}</b>
                <b>{t('fig.approve')}</b>
                {cells.slice(0, 2).map(([key, kind], i) => <motion.span key={key} data-kind={kind} {...rise(i)}>{t(`fig.${key}`)}</motion.span>)}
                <b>{t('fig.refuse')}</b>
                {cells.slice(2).map(([key, kind], i) => <motion.span key={key} data-kind={kind} {...rise(i + 2)}>{t(`fig.${key}`)}</motion.span>)}
            </div>
            <figcaption>{t('fig.costsNote')}</figcaption>
        </figure>
    );
}

function Replication() {
    const { t } = useI18n();
    return (
        <figure className="fig fig-steps">
            <ol>{['paper', 'implementation', 'reproduced', 'documented'].map((key, i) => <motion.li key={key} {...rise(i)}><em>{i + 1}</em>{t(`fig.${key}`)}</motion.li>)}</ol>
            <figcaption>{t('fig.stepsNote')}</figcaption>
        </figure>
    );
}

function Stack() {
    const { t } = useI18n();
    return (
        <figure className="fig fig-stack">
            <ol>{['Machine Learning', 'Network', 'System', 'Security'].map((field, i) => <motion.li key={field} {...rise(i)}>{field}</motion.li>)}</ol>
            <figcaption>{t('fig.stackNote')}</figcaption>
        </figure>
    );
}

export function Drawing({ kind }: { kind: string | null }) {
    return kind === 'costs' ? <Costs /> : kind === 'replication' ? <Replication /> : kind === 'stack' ? <Stack /> : null;
}
