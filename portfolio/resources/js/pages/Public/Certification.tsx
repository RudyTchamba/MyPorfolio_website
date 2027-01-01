import { usePage } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { useI18n } from '../../lib/i18n';
import { A, Prose } from '../../site/link';
import { ToolTags } from '../../site/tools';
import { Words } from '../../site/ui';
import type { Certification as Item, SharedProps } from '../../types';

export default function Certification({ certification: c }: { certification: Item }) {
    const { t } = useI18n();
    const { site } = usePage<SharedProps>().props;
    const facts = ([
        [t('issuer'), c.issuer], [t('type'), c.kind], [t('theme'), c.topic], [t('issued'), c.issued], [t('expires'), c.expires],
        [t('credentialId'), c.credentialId], [t('tools'), c.tools.length ? <ToolTags tools={c.tools} /> : ''],
    ] as [string, ReactNode][]).filter(([, value]) => value);

    return (
        <article className="a-detail">
            <header className="a-detail-head wrap" data-anchor>
                <A className="btn-text" href={`${site.locale === 'fr' ? '/fr' : ''}/certifications`} data-flip="move">← {t('allCertificates')}</A>
                <h1><Words text={c.title || c.name} /></h1>
                {c.title && c.title !== c.name ? <p data-flip="move">{c.name}</p> : null}
                {c.verificationUrl || c.documentUrl ? (
                    <p className="a-links" data-flip="move">
                        {c.verificationUrl ? <A className="btn-line" href={c.verificationUrl} data-track="certificate">{t('verify')} <ArrowUpRight size={15} aria-hidden /></A> : null}
                        {c.documentUrl ? <A className="btn-line" href={c.documentUrl} data-track="certificate">{t('document')} <ArrowUpRight size={15} aria-hidden /></A> : null}
                    </p>
                ) : null}
            </header>
            {c.image ? <figure className="a-cert-shot wrap" data-anchor><img src={c.image.src} srcSet={c.image.srcset} sizes="900px" alt={c.image.alt} /></figure> : null}
            <div className="a-detail-grid wrap">
                <dl className="a-facts">{facts.map(([label, value]) => <div key={label} data-flip="move"><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
                <div className="a-parts">
                    {c.description ? <section data-anchor data-group><h2 data-flip="move">{t('details')}</h2><p data-flip="move">{c.description}</p></section> : null}
                    {c.outcomes ? <section data-anchor data-group><h2 data-flip="move">{t('learned')}</h2><Prose html={c.outcomes} /></section> : null}
                </div>
            </div>
        </article>
    );
}
