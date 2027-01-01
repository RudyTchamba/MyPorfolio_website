import { usePage } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { Drawing } from '../../site/drawings';
import { A, Prose } from '../../site/link';
import { CallToAction } from '../../site/parts';
import { Gloss, OutputList, State } from '../../site/research';
import { ToolTags } from '../../site/tools';
import { Reveal, Words } from '../../site/ui';
import type { Closing, Research, SharedProps } from '../../types';

export default function ResearchItem({ entry, next, cta }: { entry: Research; next: Research | null; cta: Closing }) {
    const { t } = useI18n();
    const { site } = usePage<SharedProps>().props;
    const lists: [string, string[]][] = [[t('researchQuestions'), entry.questions], [t('myContribution'), entry.contributions], [t('takePartIn'), entry.activities], [t('methods'), entry.methods]];

    return (
        <>
            <article className="ar-detail">
                <header className="ar-detail-head" data-anchor>
                    <span className="ar-ground" data-flip="box" aria-hidden />
                    <div className="wrap">
                        <A className="btn-text" href={`${site.locale === 'fr' ? '/fr' : ''}/research`} data-flip="move">← {t('allResearch')}</A>
                        <State entry={entry} />
                        <h1 lang={entry.titleLang ?? undefined} data-long={entry.title.length > 70}><Words text={entry.title} /></h1>
                        <Gloss entry={entry} />
                    </div>
                </header>
                <div className="ar-body wrap">
                    <aside className="ar-rail">
                        {entry.where.length ? <div data-flip="move"><h2>{t('where')}</h2>{entry.where.map((o) => <p key={o.slug}><A href={o.url}>{o.name}</A><small>{[o.kind, o.relation].filter(Boolean).join(' · ')}</small></p>)}</div> : null}
                        {entry.people.length ? <div data-flip="move"><h2>{t('with')}</h2>{entry.people.map((p) => <p key={p.name}>{p.url ? <A href={p.url} data-track="profile-link">{p.name}</A> : p.name}<small>{p.role}</small></p>)}</div> : null}
                        {entry.tools.length ? <div data-flip="move"><h2>{t('tools')}</h2><ToolTags tools={entry.tools} /></div> : null}
                    </aside>
                    <div className="ar-sections">
                        <p className="ar-lead" data-flip="move">{entry.summary}</p>
                        {entry.context ? <section data-anchor data-group><h2 data-flip="move">{t('section.context')}</h2><Prose html={entry.context} /></section> : null}
                        {entry.objective ? <section data-anchor data-group><h2 data-flip="move">{t('objective')}</h2><Prose html={entry.objective} /></section> : null}
                        {entry.figure ? <div className="ar-inline-figure" data-anchor><Drawing kind={entry.figure} /></div> : null}
                        {entry.image ? <figure className="ar-inline-figure" data-anchor><img src={entry.image.src} srcSet={entry.image.srcset} sizes="760px" alt={entry.image.alt} loading="lazy" />{entry.image.caption ? <figcaption>{entry.image.caption}</figcaption> : null}</figure> : null}
                        {lists.filter(([, items]) => items.length).map(([title, items]) => (
                            <Reveal key={title}>
                                <section data-anchor data-group><h2 data-flip="move">{title}</h2><ul className="a-points">{items.map((line) => <li key={line} data-flip="move">{line}</li>)}</ul></section>
                            </Reveal>
                        ))}
                        {entry.sections.map((section) => <section key={section.key} data-anchor data-group><h2 data-flip="move">{t(`section.${section.key}`)}</h2><Prose html={section.html} /></section>)}
                        {entry.outputs.length ? <section data-anchor data-group><h2 data-flip="move">{t('outputs')}</h2><OutputList outputs={entry.outputs} linkBack={false} /></section> : null}
                        {entry.related.length || entry.links.length ? (
                            <p className="a-links" data-flip="move">
                                {entry.related.map((r) => <A key={r.label} className="btn-text" href={r.url}>{r.label} <ArrowRight size={15} aria-hidden /></A>)}
                                {entry.links.map((l) => <A key={l.url} className="btn-text" href={l.url}>{l.label} <ArrowUpRight size={15} aria-hidden /></A>)}
                            </p>
                        ) : null}
                    </div>
                </div>
                {next ? (
                    <A className="a-next wrap" href={next.url} data-anchor>
                        <small data-flip="move">{t('nextResearch')}</small>
                        <strong><Words text={next.shortTitle} /></strong>
                    </A>
                ) : null}
            </article>
            <CallToAction cta={cta} />
        </>
    );
}
