import { motion } from 'motion/react';
import { useState } from 'react';
import { useI18n } from '../../lib/i18n';
import { CallToAction, CertificateCard, PageTitle } from '../../site/parts';
import type { Certification, Closing, Heading } from '../../types';

export default function Certifications({ heading, intro, certifications, cta }: Heading & { certifications: Certification[]; cta: Closing }) {
    const { t } = useI18n();
    const topics = [...new Set(certifications.map((c) => c.topic).filter(Boolean))];
    const [topic, setTopic] = useState('');
    return (
        <>
            <PageTitle title={heading} intro={intro} />
            {topics.length > 1 ? (
                <div className="a-filters wrap" data-anchor>
                    <div role="group" aria-label={t('filterBySubject')}>
                        {['', ...topics].map((option) => (
                            <button key={option || 'all'} type="button" aria-pressed={topic === option} onClick={() => setTopic(option)} data-flip="move">
                                {topic === option ? <motion.i layoutId="a-topic" layoutDependency={topic} /> : null}
                                <span>{option || t('all')}</span>
                            </button>
                        ))}
                    </div>
                </div>
            ) : null}
            <ul className="a-gallery wrap">
                {certifications.filter((c) => !topic || c.topic === topic).map((c) => <CertificateCard key={c.slug} item={c} />)}
            </ul>
            {certifications.length ? null : <p className="a-empty wrap">{t('noCertifications')}</p>}
            <CallToAction cta={cta} />
        </>
    );
}
