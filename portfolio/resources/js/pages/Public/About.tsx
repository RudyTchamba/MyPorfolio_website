import { PathPair } from '../../site/journey';
import { Prose } from '../../site/link';
import { CallToAction, Community, PageTitle } from '../../site/parts';
import { Curtains } from '../../site/curtains';
import { Story } from '../../site/story';
import { Reveal } from '../../site/ui';
import type { AboutData } from '../../types';

export default function About({ about }: { about: AboutData }) {
    const { how, story } = about;
    return (
        <>
            <PageTitle title={about.heading} intro={about.intro || about.summary} />
            <section className="a-bio wrap" data-bare={about.gallery.length ? undefined : true}>
                {about.gallery.length ? <Curtains photos={about.gallery} /> : null}
                <div className="a-bio-text">
                    {about.biography ? <Prose html={about.biography} /> : null}
                    {about.pillars.map((p) => (
                        <Reveal key={p.key}>
                            <div className="a-bio-row" data-anchor data-group>
                                <span data-flip="move">{p.number}</span>
                                <div><h2 data-flip="move">{p.title}</h2><p data-flip="move">{p.summary}</p></div>
                            </div>
                        </Reveal>
                    ))}
                    {how.strengths || how.motto ? (
                        <Reveal>
                            <div className="a-how" data-anchor data-group>
                                <h2 data-flip="move">{how.title}</h2>
                                {how.strengths ? <p data-flip="move">{how.strengths}</p> : null}
                                {how.softSkills.length ? <ul className="a-soft">{how.softSkills.map((skill) => <li key={skill} data-flip="move">{skill}</li>)}</ul> : null}
                                {how.motto ? <blockquote data-flip="move">{how.motto}</blockquote> : null}
                                {how.availability || how.languages ? <p data-flip="move">{[how.availability, how.languages].filter(Boolean).map((s) => s.replace(/\.$/, '')).join('. ')}.</p> : null}
                            </div>
                        </Reveal>
                    ) : null}
                </div>
            </section>
            {story.chapters.length ? <Story title={story.title} motto={story.motto} chapters={story.chapters} /> : null}
            <PathPair path={about.path} />
            <Community title={about.community.title} items={about.community.items} />
            <CallToAction cta={about.cta} />
        </>
    );
}
