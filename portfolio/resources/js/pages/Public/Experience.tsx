import { Jobs, JourneySwitch } from '../../site/journey';
import { CallToAction, Toolbox } from '../../site/parts';
import { Words } from '../../site/ui';
import type { Closing, Heading, Job, ToolGroup } from '../../types';

type Props = Heading & { jobs: Job[]; educationCount: number; educationUrl: string | null; toolbox: { title: string; groups: ToolGroup[] }; cta: Closing };

export default function Experience({ page }: { page: Props }) {
    return (
        <>
            <JourneySwitch current="experience" jobs={page.jobs.length} degrees={page.educationCount} otherUrl={page.educationUrl} />
            <header className="ax-head wrap" data-anchor>
                <h1><Words text={page.heading} /></h1>
                {page.intro ? <p data-flip="move">{page.intro}</p> : null}
            </header>
            <Jobs jobs={page.jobs} />
            <Toolbox title={page.toolbox.title} groups={page.toolbox.groups} />
            <CallToAction cta={page.cta} />
        </>
    );
}
