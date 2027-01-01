import { ArrowUpRight } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { Degrees, JourneySwitch } from '../../site/journey';
import { A } from '../../site/link';
import { CallToAction } from '../../site/parts';
import { Words } from '../../site/ui';
import type { Closing, Degree, Heading } from '../../types';

type Props = Heading & { items: Degree[]; experienceCount: number; experienceUrl: string | null; certificationsUrl: string | null; cta: Closing };

export default function Education({ page }: { page: Props }) {
    const { t } = useI18n();
    return (
        <>
            <div className="ax-edu">
                <span className="ax-edu-ground" data-flip="box" aria-hidden />
                <JourneySwitch current="education" jobs={page.experienceCount} degrees={page.items.length} otherUrl={page.experienceUrl} />
                <header className="ax-head wrap" data-anchor>
                    <h1><Words text={page.heading} /></h1>
                    {page.intro ? <p data-flip="move">{page.intro}</p> : null}
                </header>
                <Degrees degrees={page.items} />
                {page.certificationsUrl ? <p className="ax-foot wrap" data-flip="move"><A className="btn-text" href={page.certificationsUrl}>{t('certifications')} <ArrowUpRight size={15} aria-hidden /></A></p> : null}
            </div>
            <CallToAction cta={page.cta} />
        </>
    );
}
