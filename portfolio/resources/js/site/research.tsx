/* Research is shown as places: where, with whom, and what I did. */
import { motion } from 'motion/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import type { Output, Research } from '../types';
import { Drawing } from './drawings';
import { A, Prose } from './link';
import { Reveal, Words } from './ui';

export const State = ({ entry }: { entry: Research }) => (
    <p className="ar-state" data-flip="move"><em data-status={entry.status}>{entry.statusLabel}</em>{[entry.nature, entry.period].filter(Boolean).join(' · ')}</p>
);

/** A title written in another language is marked as such, and given in the page's language beside it. */
export function Gloss({ entry }: { entry: Research }) {
    const { t } = useI18n();
    return entry.gloss ? <p className="gloss"><span>{t('inThisLanguage')}</span> {entry.gloss}.</p> : null;
}

/** Each line appears only when there is something true to put in it. */
function Context({ entry }: { entry: Research }) {
    const { t } = useI18n();
    if (!entry.where.length && !entry.people.length && !entry.contributions.length) return null;
    return (
        <dl className="ar-who">
            {entry.where.length ? <div data-flip="move"><dt>{t('where')}</dt><dd>{entry.where.map((o) => <A key={o.slug} href={o.url}>{o.name}</A>)}</dd></div> : null}
            {entry.people.length ? <div data-flip="move"><dt>{t('with')}</dt><dd>{entry.people.map((p) => <span key={p.name}>{p.name}</span>)}</dd></div> : null}
            {entry.contributions.length ? <div data-flip="move"><dt>{t('myPart')}</dt><dd><span>{entry.contributions[0]}</span></dd></div> : null}
        </dl>
    );
}

/** Three treatments in turn, so a new entry gets a composition of its own without any design work. */
export function Spotlight({ entry, index }: { entry: Research; index: number }) {
    const { t } = useI18n();
    return (
        <article className="ar-spot" data-variant={index % 3} data-anchor data-group>
            <span className="ar-ground" data-flip="box" aria-hidden />
            {index % 3 === 2 && entry.where[0] ? <span className="ar-mark wrap" aria-hidden>{entry.where[0].name}</span> : null}
            <div className="wrap ar-grid">
                <Reveal className="ar-text">
                    <State entry={entry} />
                    <h2 lang={entry.titleLang ?? undefined} data-long={entry.title.length > 70}><A href={entry.url} data-track="research-open"><Words text={entry.title} /></A></h2>
                    <Gloss entry={entry} />
                    <p data-flip="move">{entry.summary}</p>
                    <Context entry={entry} />
                    <A className="btn-line" data-track="research-open" href={entry.url} data-flip="move">{t('openResearch')} <ArrowRight size={16} aria-hidden /></A>
                </Reveal>
                {entry.figure ? <div className="ar-figure"><Drawing kind={entry.figure} /></div>
                    : entry.image ? <div className="ar-figure"><img src={entry.image.src} srcSet={entry.image.srcset} sizes="520px" alt={entry.image.alt} loading="lazy" /></div> : null}
            </div>
        </article>
    );
}

export function OutputList({ outputs, linkBack = true }: { outputs: Output[]; linkBack?: boolean }) {
    const { t } = useI18n();
    return (
        <ul className="ar-outlist">
            {outputs.map((o) => (
                <li key={o.title} data-group data-anchor>
                    <em data-flip="move">{o.typeLabel}</em>
                    <div>
                        <h3 data-flip="move">{o.title}{o.venue ? <span>, {o.venue}</span> : null}</h3>
                        {o.authors || o.date ? <p data-flip="move">{[o.authors, o.date].filter(Boolean).join(' · ')}</p> : null}
                        {o.note ? <p data-flip="move">{o.note}</p> : null}
                        {o.abstract ? <Prose html={o.abstract} /> : null}
                        <p className="a-links" data-flip="move">
                            {linkBack && o.from ? <A className="btn-text" href={o.from.url}>{t('from')}: {o.from.title}</A> : null}
                            {o.url ? <A className="btn-text" href={o.url}>{o.urlLabel} <ArrowUpRight size={14} aria-hidden /></A> : null}
                            {o.doi ? <A className="btn-text" href={`https://doi.org/${o.doi}`}>DOI <ArrowUpRight size={14} aria-hidden /></A> : null}
                        </p>
                    </div>
                </li>
            ))}
        </ul>
    );
}

export function Places({ places }: { places: { slug: string; url: string; name: string; kind: string }[] }) {
    if (!places.length) return null;
    return (
        <ul className="ar-places">
            {places.map((o, i) => (
                <motion.li key={o.slug} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 * i }}>
                    <A href={o.url} data-flip="move"><strong>{o.name}</strong><span>{o.kind}</span></A>
                </motion.li>
            ))}
        </ul>
    );
}
