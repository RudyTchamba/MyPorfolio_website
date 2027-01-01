import { usePage } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { useI18n } from '../../lib/i18n';
import { LivingCover } from '../../site/covers';
import { A, Prose } from '../../site/link';
import { ToolTags } from '../../site/tools';
import { Reveal, Words } from '../../site/ui';
import type { PillarInfo, Project, ProjectDetail, SharedProps } from '../../types';

export default function Page({ project, next, pillars }: { project: ProjectDetail; next: Project | null; pillars: PillarInfo[] }) {
    const { t } = useI18n();
    const { site } = usePage<SharedProps>().props;
    const kinds = project.pillars.map((key) => pillars.find((p) => p.key === key)?.short).filter(Boolean).join(' · ');
    const facts = ([
        [t('type'), project.typeLabel],
        [t('period'), project.period],
        [t('kindOfWork'), kinds],
        [t('collaborators'), project.collaborators.length ? project.collaborators.map((c) => (c.role ? `${c.name} (${c.role})` : c.name)).join(', ') : ''],
        [t('tools'), project.tools.length ? <ToolTags tools={project.tools} /> : ''],
    ] as [string, ReactNode][]).filter(([, value]) => value);
    const back = `${site.locale === 'fr' ? '/fr' : ''}/projects`;

    return (
        <article className="a-detail">
            <header className="a-detail-head wrap" data-anchor>
                <A className="btn-text" href={back} data-flip="move">← {t('allWork')}</A>
                <h1><Words text={project.title} /></h1>
                <p data-flip="move">{project.summary}</p>
                {project.links.length ? <p className="a-links" data-flip="move">{project.links.map((l) => <A key={l.url} className="btn-line" href={l.url} data-track={/hackathon/i.test(`${l.label} ${l.url}`) ? 'hackathon' : /github\.com|gitlab\.com/.test(l.url) ? 'source' : undefined}>{l.label} <ArrowUpRight size={15} aria-hidden /></A>)}</p> : null}
            </header>
            <div className="a-detail-cover wrap" data-anchor><LivingCover project={project} sizes="(max-width: 1320px) 100vw, 1320px" /></div>
            <div className="a-detail-grid wrap">
                <dl className="a-facts">
                    {facts.map(([label, value]) => <div key={label} data-flip="move"><dt>{label}</dt><dd>{value}</dd></div>)}
                </dl>
                <div className="a-parts">
                    {project.highlights.length ? (
                        <Reveal>
                            <section data-anchor data-group>
                                <h2 data-flip="move">{t('whatWasDone')}</h2>
                                <ul className="a-points">{project.highlights.map((point) => <li key={point} data-flip="move">{point}</li>)}</ul>
                            </section>
                        </Reveal>
                    ) : null}
                    {project.sections.map((section) => (
                        <Reveal key={section.key}>
                            <section data-anchor data-group>
                                <h2 data-flip="move">{t(`section.${section.key}`)}</h2>
                                <Prose html={section.html} />
                            </section>
                        </Reveal>
                    ))}
                </div>
            </div>
            {project.gallery.length ? (
                <ul className="a-shots wrap">
                    {project.gallery.map((image) => (
                        <li key={image.src} data-anchor data-group>
                            <figure>
                                <img src={image.src} srcSet={image.srcset} sizes="(max-width: 767px) 100vw, 640px" alt={image.alt} width={image.width} height={image.height} loading="lazy" />
                                {image.caption ? <figcaption data-flip="move">{image.caption}</figcaption> : null}
                            </figure>
                        </li>
                    ))}
                </ul>
            ) : null}
            {next ? (
                <A className="a-next wrap" data-track="project-open" href={next.url} data-anchor>
                    <small data-flip="move">{t('nextProject')}</small>
                    <strong><Words text={next.title} /></strong>
                </A>
            ) : null}
        </article>
    );
}
