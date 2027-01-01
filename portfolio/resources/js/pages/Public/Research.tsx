import { ArrowUpRight } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { A } from '../../site/link';
import { CallToAction, SectionHead } from '../../site/parts';
import { OutputList, Places, Spotlight } from '../../site/research';
import { Words } from '../../site/ui';
import type { Closing, Heading, Organisation, Output, Research as Entry } from '../../types';

type Props = Heading & { entries: Entry[]; affiliations: { title: string; items: Organisation[] }; outputs: { title: string; items: Output[] }; cta: Closing };

export default function Research({ page }: { page: Props }) {
    const { t } = useI18n();
    const places = [...new Map(page.entries.flatMap((r) => r.where).map((o) => [o.slug, o])).values()];
    const published = page.outputs.items.some((o) => o.type === 'poster' || o.type === 'publication');
    return (
        <>
            <header className="ar-head wrap" data-anchor>
                <h1><Words text={page.heading} /></h1>
                {page.intro ? <p data-flip="move">{page.intro}</p> : null}
                <Places places={places} />
            </header>

            {page.entries.map((entry, i) => <Spotlight key={entry.slug} entry={entry} index={i} />)}
            {page.entries.length ? null : <p className="a-empty wrap">{t('nothingYet')}</p>}

            {page.affiliations.items.length ? (
                <section className="ar-affil wrap">
                    <SectionHead title={page.affiliations.title} />
                    <ul>
                        {page.affiliations.items.map((o) => (
                            <li key={o.slug} data-group data-anchor>
                                <A href={o.url}>
                                    <small data-flip="move">{o.kind}</small>
                                    <strong data-flip="move">{o.name}</strong>
                                    <span data-flip="move">{o.relation}{o.researchCount ? '' : ` · ${t('notResearchProject')}`}</span>
                                    <ArrowUpRight size={22} aria-hidden />
                                </A>
                            </li>
                        ))}
                    </ul>
                </section>
            ) : null}

            {page.outputs.items.length ? (
                <section className="ar-outputs wrap">
                    <SectionHead title={page.outputs.title} />
                    <OutputList outputs={page.outputs.items} />
                    {published ? null : <p className="ar-none" data-flip="move">{t('noPublications')}</p>}
                </section>
            ) : null}
            <CallToAction cta={page.cta} />
        </>
    );
}
