import { useI18n } from '../../lib/i18n';
import { CallToAction, Community, PageTitle, Results } from '../../site/parts';
import type { Achievement, Closing, Heading, Involvement } from '../../types';

type Props = Heading & { achievements: Achievement[]; community: { title: string; items: Involvement[] }; cta: Closing };

export default function Achievements({ heading, intro, achievements, community, cta }: Props) {
    const { t } = useI18n();
    return (
        <>
            <PageTitle title={heading} intro={intro} />
            {achievements.length ? <section className="wrap a-block"><Results items={achievements} full /></section> : <p className="a-empty wrap">{t('nothingYet')}</p>}
            <Community title={community.title} items={community.items} />
            <CallToAction cta={cta} />
        </>
    );
}
