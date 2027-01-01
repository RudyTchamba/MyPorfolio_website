import { AnimatePresence, motion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { ArrowDown, ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';
import { Fragment, useRef, useState, type ReactNode } from 'react';
import { useI18n } from '../../lib/i18n';
import { Cast } from '../../site/cast';
import { LivingCover } from '../../site/covers';
import { PathPair } from '../../site/journey';
import { A } from '../../site/link';
import { useLessMotion } from '../../site/motion';
import { CallToAction, CertificateFan, Results, SectionHead } from '../../site/parts';
import { usePresentation } from '../../site/presentation';
import { ToolMark } from '../../site/tools';
import { Reveal, Words } from '../../site/ui';
import type { HomeData, PillarInfo, Project } from '../../types';

export default function Home({ home }: { home: HomeData }) {
    const sections: Record<string, ReactNode> = {
        statement: home.hero.line ? <Statement line={home.hero.line} /> : null,
        work: home.work.items.length ? <Scenes work={home.work} /> : null,
        about: home.about.text ? <AboutTeaser about={home.about} /> : null,
        path: <PathPair path={home.path} />,
        research: home.research.items.length ? <ResearchChapter research={home.research} /> : null,
        results: home.results.items.length ? <Competition results={home.results} /> : null,
        certifications: home.certifications.items.length ? <Certificates data={home.certifications} /> : null,
        cta: <CallToAction cta={home.cta} full />,
    };
    return (
        <>
            <Hero hero={home.hero} />
            {home.sections.map((key) => <Fragment key={key}>{sections[key]}</Fragment>)}
        </>
    );
}

/** The interaction a link stands for, when the address alone says it (docs/analytics.md). */
const track = (url: string) =>
    /\/contact$/.test(url) ? 'cta-touch' : /\/projects$/.test(url) ? 'cta-work' : /\/projects\//.test(url) ? 'project-open' : /\/research(\/|$)/.test(url) ? 'research-open' : undefined;

function Feature({ pillar }: { pillar: PillarInfo }) {
    const { feature } = pillar;
    if (feature.kind === 'skills') {
        return feature.tools.length ? (
            <div>
                <small>{feature.label}</small>
                <p className="a-tools">{feature.tools.map((tool, i) => <motion.b key={tool.name} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.06 * i }}><ToolMark tool={tool} />{tool.name}</motion.b>)}</p>
            </div>
        ) : null;
    }
    if (!feature.text) return null;
    const inside = (
        <>
            <small>{feature.label}</small>
            <strong>{feature.text}</strong>
            {feature.note && feature.url ? <span>{feature.note} <ArrowRight size={14} aria-hidden /></span> : null}
        </>
    );
    return feature.url ? <A href={feature.url} data-track={track(feature.url)}>{inside}</A> : <div>{inside}</div>;
}

function Hero({ hero }: { hero: HomeData['hero'] }) {
    const ref = useRef<HTMLElement>(null);
    const { t } = useI18n();
    const { pillars } = hero;
    // The stage introduces the pillars in turn until a visitor picks one.
    const show = usePresentation(ref, pillars.length);
    const pillar = pillars[show.index] as PillarInfo | undefined;
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
    const drift = useTransform(scrollYProgress, [0, 1], [0, -90]);
    const sink = useTransform(scrollYProgress, [0, 1], [0, 60]);
    const choose = (i: number) => show.choose(i);
    const styles = { primary: 'btn-primary', secondary: 'btn-line', tertiary: 'btn-text' } as const;

    return (
        <section className="a-hero" data-pillar={pillar?.key} ref={ref} data-anchor>
            <span className="a-ground" data-flip="box" aria-hidden />
            <motion.h1 className="a-name" style={{ x: drift }}>
                <motion.span initial={{ y: '40%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}><span data-flip="move">{hero.first}</span></motion.span>{' '}
                <motion.span initial={{ y: '40%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8, delay: 0.09, ease: [0.22, 1, 0.36, 1] }}><span data-flip="move">{hero.last}</span></motion.span>
            </motion.h1>

            {/* The figure moves when the pillar changes (Motion) and when the mode changes (the engine). */}
            {pillar?.photo ? (
                <motion.div className="a-figure" layout layoutDependency={pillar.key} transition={{ type: 'spring', stiffness: 120, damping: 20 }} style={{ y: sink }}>
                    <div className="a-figure-box" data-flip="box">
                        <Cast pillar={pillar.key} who={pillar.photo} reduced={show.reduced} />
                    </div>
                    {show.reduced || pillars.length < 2 ? null : (
                        <button type="button" className="a-cast-play" onClick={show.toggle} data-track="slides-pause" aria-label={show.playing ? t('pauseIntro') : t('playIntro')}>
                            {show.playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
                        </button>
                    )}
                </motion.div>
            ) : null}

            <div className="a-lede" data-flip="move">
                {hero.line ? <p>{hero.line}</p> : null}
                {hero.availability ? <p className="a-seeking">{hero.availability}</p> : null}
                <div className="a-actions">
                    {hero.actions.map((action) => (
                        <A key={action.kind} className={styles[action.kind]} href={action.url} data-track={track(action.url)}>
                            {action.label}
                            {action.external ? <ArrowUpRight size={15} aria-hidden /> : action.kind === 'primary' ? <ArrowRight size={17} aria-hidden /> : null}
                        </A>
                    ))}
                </div>
            </div>

            {pillar ? (
                <div className="a-feature" data-flip="move" aria-live="polite">
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div key={pillar.key} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
                            <Feature pillar={pillar} />
                        </motion.div>
                    </AnimatePresence>
                </div>
            ) : null}

            {pillars.length ? (
                <div className="a-switch" role="tablist" aria-label={t('kindsOfWork')} style={{ gridTemplateColumns: `repeat(${pillars.length}, 1fr)` }}>
                    {pillars.map((p, i) => (
                        <button key={p.key} type="button" role="tab" data-track="pillar" aria-selected={pillar?.key === p.key} data-pillar={p.key} onClick={() => choose(i)} onPointerEnter={(e) => e.pointerType === 'mouse' && choose(i)} data-flip="move">
                            {pillar?.key === p.key ? (
                                <motion.i layoutId="a-light" layoutDependency={pillar.key} data-timed={show.playing}>
                                    {show.playing ? <b key={p.key} data-running={show.running} onAnimationEnd={show.next} /> : null}
                                </motion.i>
                            ) : null}
                            <span>{p.number}</span>
                            <b>{p.title}</b>
                            <em>{p.verbs}</em>
                        </button>
                    ))}
                </div>
            ) : null}
            <button type="button" className="a-more" onClick={() => scrollBy({ top: innerHeight * 0.85, behavior: 'smooth' })} data-flip="move">
                {t('scroll')} <ArrowDown size={14} aria-hidden />
            </button>
        </section>
    );
}

function LitWord({ word, range, progress }: { word: string; range: [number, number]; progress: MotionValue<number> }) {
    const opacity = useTransform(progress, range, [0.14, 1]);
    // With reduced motion the sentence is simply there to read.
    const still = useLessMotion();
    if (still) return <span className="w" data-flip="move">{word}</span>;
    return <motion.span className="w" style={{ opacity }} data-flip="move">{word}</motion.span>;
}

/** The positioning sentence lights up word by word as it is read. */
function Statement({ line }: { line: string }) {
    const ref = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.45'] });
    const words = line.split(' ');
    return (
        <section className="a-statement" data-anchor>
            <div ref={ref} className="wrap">
                <p aria-label={line}>
                    {words.map((w, i) => <Fragment key={i}><LitWord word={w} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} />{' '}</Fragment>)}
                </p>
            </div>
        </section>
    );
}

const meta = (p: Project) => [p.typeLabel, p.period].filter(Boolean).join(' · ');

function Scenes({ work }: { work: HomeData['work'] }) {
    const [lead, ...rest] = work.items;
    const { t } = useI18n();
    const reduced = useLessMotion();
    const [chosen, setPlay] = useState<boolean | null>(null);
    const play = chosen ?? !reduced;
    const animated = work.items.some((p) => p.illustration && !p.cover);
    return (
        <section className="a-scenes wrap">
            <header className="a-head" data-anchor>
                <h2><Words text={work.title} /></h2>
                <div className="a-head-actions" data-flip="move">
                    {animated ? <button type="button" className="a-play" data-track="covers-pause" onClick={() => setPlay(!play)}>{play ? <Pause size={15} aria-hidden /> : <Play size={15} aria-hidden />}{play ? t('pauseAnimations') : t('playAnimations')}</button> : null}
                    {work.url ? <A className="btn-text" href={work.url} data-track="cta-work">{t('allProjects')} <ArrowRight size={15} aria-hidden /></A> : null}
                </div>
            </header>
            <article className="a-scene" data-group>
                <span className="a-scene-ground" data-flip="box" aria-hidden />
                <div className="a-scene-text">
                    <p className="a-meta" data-flip="move">{meta(lead)}</p>
                    <h3><A href={lead.url} data-track="project-open"><Words text={lead.title} /></A></h3>
                    <p data-flip="move">{lead.summary}</p>
                    <A className="a-open" data-track="project-open" href={lead.url} data-flip="move">{t('openProject')} <ArrowRight size={16} aria-hidden /></A>
                </div>
                <A className="a-scene-link" data-track="project-open" href={lead.url} tabIndex={-1} aria-hidden><LivingCover project={lead} play={play} /></A>
            </article>
            <ul className="a-rest">
                {rest.map((p, i) => (
                    <motion.li key={p.slug} initial={{ opacity: 0, y: 48 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }} data-group data-anchor>
                        <A href={p.url} data-track="project-open">
                            <LivingCover project={p} play={play} sizes="(max-width: 767px) 100vw, 420px" />
                            <span className="a-meta" data-flip="move">{meta(p)}</span>
                            <h3 data-flip="move">{p.title}</h3>
                        </A>
                    </motion.li>
                ))}
            </ul>
        </section>
    );
}

function AboutTeaser({ about }: { about: HomeData['about'] }) {
    const { t } = useI18n();
    return (
        <section className="a-about wrap" data-anchor>
            {about.photo ? <div className="a-about-photo"><div data-flip="box"><img src={about.photo.src} srcSet={about.photo.srcset} sizes="340px" alt={about.photo.alt} loading="lazy" /></div></div> : null}
            <Reveal className="a-about-text">
                <h2><Words text={about.title} /></h2>
                <p data-flip="move">{about.text}</p>
                {about.url ? <A className="btn-text" data-track="cta-about" href={about.url} data-flip="move">{t('moreAboutMe')} <ArrowRight size={15} aria-hidden /></A> : null}
            </Reveal>
        </section>
    );
}

function ResearchChapter({ research }: { research: HomeData['research'] }) {
    const { t } = useI18n();
    return (
        <section className="a-chapter" data-anchor>
            <span className="a-chapter-ground" data-flip="box" aria-hidden />
            <div className="wrap">
                <p className="a-meta" data-flip="move">{research.label}</p>
                <h2><Words text={research.title} /></h2>
                <ul className="a-chapter-list">
                    {research.items.map((r) => (
                        <li key={r.slug} data-group>
                            <A href={r.url} data-track="research-open">
                                <strong data-flip="move">{r.shortTitle}</strong>
                                <span data-flip="move">{[r.nature, r.where.map((o) => o.name).join(', ')].filter(Boolean).join(' · ')}</span>
                                <small data-flip="move">{[r.statusLabel, r.period].filter(Boolean).join(' · ')}</small>
                            </A>
                        </li>
                    ))}
                </ul>
                {research.url ? <A className="btn-line" href={research.url} data-flip="move">{t('allResearch')} <ArrowRight size={16} aria-hidden /></A> : null}
            </div>
        </section>
    );
}

function Competition({ results }: { results: HomeData['results'] }) {
    const { t } = useI18n();
    return (
        <section className="a-block wrap">
            <SectionHead title={results.title} url={results.url} more={t('achievements')} />
            <Results items={results.items} />
        </section>
    );
}

function Certificates({ data }: { data: HomeData['certifications'] }) {
    const { t } = useI18n();
    return (
        <section className="a-certs wrap" data-anchor>
            <div>
                <h2><Words text={data.title} /></h2>
                {data.text ? <p data-flip="move">{data.text}</p> : null}
                {data.url ? <A className="btn-text" href={data.url} data-flip="move">{t('allCertificates')} <ArrowRight size={15} aria-hidden /></A> : null}
            </div>
            <CertificateFan items={data.items} />
        </section>
    );
}
