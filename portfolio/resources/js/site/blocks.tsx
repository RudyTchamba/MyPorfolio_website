/* The blocks a custom page is built from. Each type is declared and validated on the server; this file
   only says how each one looks. Stored content is data: nothing here renders unescaped input. */
import { Play } from 'lucide-react';
import { useState } from 'react';
import { useI18n } from '../lib/i18n';
import type { Block, Image, PillarInfo, Project, ToolGroup } from '../types';
import { LivingCover } from './covers';
import { A, Prose } from './link';
import { ToolMark } from './tools';
import { Words } from './ui';

const Picture = ({ image, sizes = '(max-width: 767px) 100vw, 640px' }: { image: Image; sizes?: string }) => (
    <img src={image.src} srcSet={image.srcset} sizes={sizes} width={image.width} height={image.height} alt={image.alt} loading="lazy" style={{ objectPosition: image.focus }} />
);

const Heading = ({ text }: { text: string }) => (text ? <header className="a-head" data-anchor><h2><Words text={text} /></h2></header> : null);

function Video({ title, embed }: { title: string; embed: string | null }) {
    const { t } = useI18n();
    const [playing, setPlaying] = useState(false);
    if (!embed) return null;
    return (
        <div className="a-video" data-flip="move">
            {playing ? (
                <iframe src={`${embed}?autoplay=1`} title={title} allow="autoplay; fullscreen" allowFullScreen />
            ) : (
                <button type="button" onClick={() => setPlaying(true)}>
                    <Play aria-hidden="true" /> <span>{t('play')}: {title}</span> <small>{t('videoNote')}</small>
                </button>
            )}
        </div>
    );
}

function BlockBody({ block, first }: { block: Block; first: boolean }) {
    // Inner titles follow the block's heading, or take its level when there is none.
    const Sub = block.heading ? 'h3' : 'h2';

    switch (block.type) {
        case 'hero': {
            const Title = first ? 'h1' : 'h2';
            return (
                <div className="a-lead" data-image={!!block.image} data-anchor>
                    <div>
                        <Title><Words text={block.title} /></Title>
                        {block.text ? <p data-flip="move">{block.text}</p> : null}
                        {block.buttonUrl && block.buttonLabel ? <p data-flip="move"><A className="btn-primary" href={block.buttonUrl}>{block.buttonLabel}</A></p> : null}
                    </div>
                    {block.image ? <Picture image={block.image} /> : null}
                </div>
            );
        }
        case 'pillars':
            return (
                <>
                    <Heading text={block.heading} />
                    {(block.pillars as PillarInfo[]).map((p) => (
                        <div className="a-bio-row" key={p.key} data-anchor data-group>
                            <span data-flip="move">{p.number}</span>
                            <div><Sub data-flip="move">{p.title}</Sub><p data-flip="move">{p.summary}</p></div>
                        </div>
                    ))}
                </>
            );
        case 'richText':
            return <div className="a-split" data-anchor><Heading text={block.heading} /><Prose html={block.html} /></div>;
        case 'image':
            return block.image ? (
                <figure className="a-figure-block" data-anchor data-group>
                    <Picture image={block.image} sizes="(max-width: 1100px) 100vw, 900px" />
                    {block.caption ? <figcaption data-flip="move">{block.caption}</figcaption> : null}
                </figure>
            ) : null;
        case 'gallery':
            return (
                <>
                    <Heading text={block.heading} />
                    <ul className="a-shots">{(block.images as Image[]).map((image) => <li key={image.src} data-anchor data-group><Picture image={image} /></li>)}</ul>
                </>
            );
        case 'video':
            return <Video title={block.title} embed={block.embed} />;
        case 'projects':
            return block.items.length ? (
                <>
                    <Heading text={block.heading} />
                    <ul className="a-rest">
                        {(block.items as Project[]).map((p) => (
                            <li key={p.slug} data-group data-anchor>
                                <A href={p.url}>
                                    <LivingCover project={p} sizes="420px" />
                                    <span className="a-meta" data-flip="move">{[p.typeLabel, p.period].filter(Boolean).join(' · ')}</span>
                                    <h3 data-flip="move">{p.title}</h3>
                                </A>
                            </li>
                        ))}
                    </ul>
                </>
            ) : null;
        case 'timeline':
            return block.entries.length ? (
                <>
                    <Heading text={block.heading} />
                    <ul className="a-community">
                        {block.entries.map((e: { title: string; place: string | null; period: string; summary: string }, i: number) => (
                            <li key={`${e.title}${i}`} data-group data-anchor>
                                <Sub data-flip="move">{e.title}</Sub>
                                <p data-flip="move">{[e.place, e.summary].filter(Boolean).join(' · ')}</p>
                                <span className="a-when" data-flip="move">{e.period}</span>
                            </li>
                        ))}
                    </ul>
                </>
            ) : null;
        case 'quote':
            return (
                <figure className="a-quote" data-anchor>
                    <blockquote data-flip="move">{block.text}</blockquote>
                    {block.attribution ? <figcaption data-flip="move">{block.attribution}</figcaption> : null}
                </figure>
            );
        case 'cta':
            return (
                <div className="a-invite" data-anchor>
                    <h2><Words text={block.title} /></h2>
                    {block.text ? <p data-flip="move">{block.text}</p> : null}
                    {block.url && block.label ? <p data-flip="move"><A className="btn-primary" href={block.url}>{block.label}</A></p> : null}
                </div>
            );
        case 'skills':
            return (
                <div className="a-toolbox">
                    <Heading text={block.heading} />
                    {(block.groups as ToolGroup[]).map((g) => (
                        <div key={g.group} data-group data-anchor>
                            <Sub data-flip="move">{g.group}</Sub>
                            <ul>{g.items.map((tool) => <li key={tool.name} data-flip="move"><ToolMark tool={tool} />{tool.name}</li>)}</ul>
                        </div>
                    ))}
                </div>
            );
        case 'statistics':
            return (
                <>
                    <Heading text={block.heading} />
                    <dl className="a-figures">
                        {block.items.map((item: { label: string; value: string; source: string }) => (
                            <div key={item.label} data-flip="move">
                                <dt>{item.label}</dt>
                                <dd>{item.value}</dd>
                                {item.source ? <dd>{item.source}</dd> : null}
                            </div>
                        ))}
                    </dl>
                </>
            );
        case 'divider':
            return <div className="a-divider" role="separator">{block.label ? <span data-flip="move">{block.label}</span> : null}</div>;
        case 'columns':
            return (
                <>
                    <Heading text={block.heading} />
                    <div className="a-columns">
                        {block.items.map((item: { heading: string; html: string; image: Image | null }, i: number) => (
                            <div key={i} data-group data-anchor>
                                {item.image ? <Picture image={item.image} /> : null}
                                {item.heading ? <Sub data-flip="move">{item.heading}</Sub> : null}
                                <Prose html={item.html} />
                            </div>
                        ))}
                    </div>
                </>
            );
        default:
            return null;
    }
}

export function Blocks({ blocks }: { blocks: Block[] }) {
    return (
        <>
            {blocks.map((block, i) => (
                <section key={block.id} className={`block block-${block.type} tone-${block.tone} ${block.hideOnMobile ? 'hide-mobile' : ''}`}>
                    {block.tone !== 'plain' ? <span className="tone-surface" data-flip="box" aria-hidden="true" /> : null}
                    <div className="wrap"><BlockBody block={block} first={i === 0} /></div>
                </section>
            ))}
        </>
    );
}
