/* Pieces shared by several pages: page head, competition results, community, certificates, the toolbox
   and the closing invitation. */
import { motion } from 'motion/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import type { Achievement, Certification, Closing, Involvement, ToolGroup } from '../types';
import { A } from './link';
import { ToolMark } from './tools';
import { Words } from './ui';

export function PageTitle({ title, intro }: { title: string; intro: string }) {
    return (
        <header className="a-title wrap" data-anchor>
            <h1><Words text={title} /></h1>
            {intro ? <p data-flip="move">{intro}</p> : null}
        </header>
    );
}

export function SectionHead({ title, url, more }: { title: string; url?: string | null; more?: string }) {
    return (
        <header className="a-head" data-anchor>
            <h2><Words text={title} /></h2>
            {url && more ? <A className="btn-text" href={url} data-flip="move">{more} <ArrowRight size={15} aria-hidden /></A> : null}
        </header>
    );
}

/** A rank written large: 1st, 2nd, 3rd (1er, 2e, 3e). */
export function Results({ items, full = false }: { items: Achievement[]; full?: boolean }) {
    const { t, locale } = useI18n();
    const suffix = (n: number) => (locale === 'fr' ? (n === 1 ? 'er' : 'e') : (({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10 < 4 && Math.floor(n / 10) % 10 !== 1 ? n % 10 : 0] ?? 'th'));
    // Directly under the page title these are the page's second level of headings.
    const Name = full ? 'h2' : 'h3';
    return (
        <ol className="a-awards">
            {items.map((a) => (
                <li key={a.id} data-anchor data-group data-unranked={a.rank ? undefined : true}>
                    {a.rank ? <p className="a-rank" data-flip="move">{a.rank}<sup>{suffix(a.rank)}</sup></p> : <span aria-hidden />}
                    <div>
                        <Name data-flip="move">{a.title}</Name>
                        <p data-flip="move">{[a.scope.charAt(0).toUpperCase() + a.scope.slice(1), a.date].filter(Boolean).join(' · ')}</p>
                        {full ? (
                            <>
                                {a.detail || a.issuer ? <p data-flip="move">{a.detail} {a.issuer ? `${t('organisedBy')} ${a.issuer}.` : ''}</p> : null}
                                {a.links.length ? <p className="a-links" data-flip="move">{a.links.map((l) => <A key={l.url} className="btn-text" href={l.url}>{l.label} <ArrowUpRight size={14} aria-hidden /></A>)}</p> : null}
                            </>
                        ) : null}
                    </div>
                </li>
            ))}
        </ol>
    );
}

export function Community({ title, items }: { title: string; items: Involvement[] }) {
    const { t } = useI18n();
    if (!items.length) return null;
    return (
        <section className="wrap a-block">
            <SectionHead title={title} />
            <ul className="a-community">
                {items.map((c) => (
                    <li key={c.id} data-group data-anchor>
                        <h3 data-flip="move">{c.role}</h3>
                        <p data-flip="move">{c.what} {c.url ? <A href={c.url} aria-label={`${t('linkFor')} ${c.what}`}>↗</A> : null}</p>
                        <span className="a-when" data-flip="move">{c.period}</span>
                    </li>
                ))}
            </ul>
        </section>
    );
}

/** The first three certificates, fanned. */
export function CertificateFan({ items }: { items: Certification[] }) {
    const turns = items.length === 1 ? [0] : items.length === 2 ? [-6, 6] : [-9, 0, 9];
    return (
        <div className="a-slots" aria-hidden>
            {turns.map((turn, i) => (
                <motion.span key={items[i].slug} initial={{ rotate: 0, y: 30, opacity: 0 }} whileInView={{ rotate: turn, y: Math.abs(turn) * 1.4, opacity: 1 }} viewport={{ once: true }} whileHover={{ y: -12 }} transition={{ type: 'spring', stiffness: 160, damping: 18, delay: i * 0.08 }}>
                    <b>{items[i].title || items[i].name}</b>
                    <small>{items[i].topic}</small>
                </motion.span>
            ))}
        </div>
    );
}

export function CertificateCard({ item }: { item: Certification }) {
    const { t } = useI18n();
    const name = item.title || item.name;
    return (
        <li data-group data-anchor>
            <A href={item.href} data-track="certificate">
                <div className="a-cert-image">
                    <div data-flip="box">
                        {item.image ? <img src={item.image.src} srcSet={item.image.srcset} sizes="420px" alt={item.image.alt} loading="lazy" /> : <><small>{item.kind}</small><span>{name}</span><em>{item.topic}</em></>}
                    </div>
                </div>
                <h2 data-flip="move">{name}</h2>
                {item.issuer || item.issued ? <p data-flip="move">{[item.issuer, item.issued].filter(Boolean).join(' · ')}</p> : null}
                <p className="a-meta" data-flip="move">{t('viewCertificate')} <ArrowUpRight size={13} aria-hidden /></p>
            </A>
        </li>
    );
}

export function Toolbox({ title, groups }: { title: string; groups: ToolGroup[] }) {
    if (!groups.length) return null;
    return (
        <section className="a-toolbox wrap">
            <SectionHead title={title} />
            {groups.map((g) => (
                <div key={g.group} data-group data-anchor data-spot={g.pillar ?? undefined}>
                    <h3 data-flip="move">{g.group}</h3>
                    <ul>
                        {g.items.map((tool, i) => (
                            <motion.li key={tool.name} whileHover={{ y: -4 }} data-flip="move" title={tool.description || undefined}>
                                {/* Each comes on stage in turn, the first time the row is seen. */}
                                <motion.span className="a-entrance" initial={{ scale: 0.3, rotate: -40, opacity: 0 }} whileInView={{ scale: 1, rotate: 0, opacity: 1 }} viewport={{ once: true, amount: 0.6 }} transition={{ type: 'spring', stiffness: 320, damping: 20, delay: 0.05 * i }}>
                                    <ToolMark tool={tool} />
                                </motion.span>
                                {tool.url ? <a href={tool.url} target="_blank" rel="noreferrer">{tool.name}</a> : tool.name}
                            </motion.li>
                        ))}
                    </ul>
                </div>
            ))}
        </section>
    );
}

export function CallToAction({ cta, full = false }: { cta: Closing; full?: boolean }) {
    return (
        <section className="a-cta wrap" data-full={full} data-anchor>
            <h2><Words text={cta.title} /></h2>
            {full && cta.note ? <p className="a-cta-note" data-flip="move">{cta.note}</p> : null}
            <div className="a-actions" data-flip="move">
                {cta.url ? <A className="btn-primary" href={cta.url} data-track="cta-closing">{cta.button} <ArrowRight size={17} aria-hidden /></A> : null}
                {cta.secondary ? <A className="btn-line" href={cta.secondary.url}>{cta.secondary.label} <ArrowUpRight size={15} aria-hidden /></A> : null}
            </div>
        </section>
    );
}
