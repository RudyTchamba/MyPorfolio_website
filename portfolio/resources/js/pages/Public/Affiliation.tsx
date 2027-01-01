import { usePage } from '@inertiajs/react';
import { useI18n } from '../../lib/i18n';
import { A } from '../../site/link';
import { CallToAction, SectionHead } from '../../site/parts';
import { OutputList, State } from '../../site/research';
import { Words } from '../../site/ui';
import type { Closing, Organisation, Output, Research, SharedProps } from '../../types';

export default function Affiliation({ organisation: place, research, outputs, cta }: { organisation: Organisation; research: Research[]; outputs: Output[]; cta: Closing }) {
    const { t } = useI18n();
    const { site } = usePage<SharedProps>().props;
    return (
        <>
            <article className="ar-place">
                <header className="ar-place-head" data-anchor>
                    <span className="ar-ground" data-flip="box" aria-hidden />
                    <div className="wrap">
                        <A className="btn-text" href={`${site.locale === 'fr' ? '/fr' : ''}/research`} data-flip="move">← {t('allResearch')}</A>
                        <p className="ar-state" data-flip="move">{place.kind}</p>
                        <h1><Words text={place.name} /></h1>
                        {place.longName ? <p className="ar-long" data-flip="move">{place.longName}</p> : null}
                        {place.note ? <p data-flip="move">{place.note}</p> : null}
                    </div>
                </header>
                <dl className="ar-facts wrap">
                    {place.relation ? <div data-flip="move"><dt>{t('myRelationship')}</dt><dd>{place.relation}</dd></div> : null}
                    {place.lead ? <div data-flip="move"><dt>{t('ledBy')}</dt><dd>{place.lead}</dd></div> : null}
                    {place.parent ? <div data-flip="move"><dt>{t('partOf')}</dt><dd><A href={place.parent.url}>{place.parent.name}</A></dd></div> : null}
                    {place.link ? <div data-flip="move"><dt>{t('website')}</dt><dd><A href={place.link} data-track="profile-link">{place.linkLabel} ↗</A></dd></div> : null}
                </dl>
                {place.partners.length ? (
                    <section className="ar-partners wrap" data-anchor>
                        <h2 data-flip="move">{t('partners')}</h2>
                        <ul>{place.partners.map((p) => <li key={p} data-flip="move">{p}</li>)}</ul>
                    </section>
                ) : null}
                <section className="ar-here wrap">
                    <SectionHead title={t('researchHere')} />
                    {research.length ? research.map((r) => (
                        <A key={r.slug} href={r.url} data-group data-anchor>
                            <State entry={r} />
                            <strong data-flip="move" lang={r.titleLang ?? undefined}>{r.title}</strong>
                            <span data-flip="move">{[...r.activities, ...r.contributions].slice(0, 2).join(' ') || r.summary}</span>
                            {r.where.length > 1 ? <span data-flip="move">{t('also')}: {r.where.filter((o) => o.slug !== place.slug).map((o) => o.name).join(', ')}</span> : null}
                        </A>
                    )) : <p data-flip="move">{t('noResearchHere')}</p>}
                </section>
                {outputs.length ? <section className="ar-outputs wrap"><SectionHead title={t('outputsFromHere')} /><OutputList outputs={outputs} /></section> : null}
            </article>
            <CallToAction cta={cta} />
        </>
    );
}
