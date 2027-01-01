import { AnimatePresence, motion, useMotionValue, useScroll, useSpring, useTransform, type MotionValue, useReducedMotion } from 'motion/react';
import { ArrowDown, ArrowRight, ArrowUpRight, Search, Pause, Play } from 'lucide-react';
import { Fragment, useRef, useState, type ReactNode } from 'react';
import Admin from '../shared/Admin';
import { achievements, certifications, community, meta, periodOf, person, pillars, projects, skills, type Achievement, type Certification, type Pillar, type Project } from '../shared/content';
import { Field, SendButton, useContactForm } from '../shared/forms';
import { useResearch } from '../shared/research';
import { PageSwap, SiteNav } from '../shared/site';
import { Reveal, useNavMode, Words } from '../shared/ui';
import { Education, Experience, PathPair } from './journey';
import { Affiliation, ResearchDetail, ResearchHome } from './research';
import { Cast } from './cast';
import { Curtains } from './gallery';
import { LivingCover } from './scenes';
import { Story } from './story';
import { photos } from '../shared/photos';
import { usePresentation } from '../shared/usePresentation';
import './stage.css';
import { ToolMark, ToolTags } from '../shared/tools';
import './photos.css';

const go = (path = '') => `#/a${path}`;

export default function Stage({ route }: { route: string[] }) {
    const { mode, toggle } = useNavMode();
    const [page = 'home', item, sub] = route;
    if (page === 'admin') return <Admin variant="a" route={route.slice(1)} />;
    const view = {
        home: <HomePage />, about: <About />, projects: item ? <Detail slug={item} /> : <Projects />,
        experience: <><Experience /><Toolbox /><CallToAction /></>, education: <><Education /><CallToAction /></>,
        research: item === 'at' ? <><Affiliation id={sub} /><CallToAction /></> : item ? <><ResearchDetail slug={item} />{item === 'cost-sensitive-credit-scoring' ? <ResearchPhoto /> : null}<CallToAction /></> : <><ResearchHome /><CallToAction /></>, certifications: <Certifications />, achievements: <Achievements />, contact: <Contact />,
    }[page] ?? <HomePage />;

    return (
        <div className="a">
            <SiteNav base="a" section={page} mode={mode} toggle={toggle} />
            <div className="shell">
                <main>
                    <PageSwap id={route.join('/') || 'home'} variants={{ initial: { opacity: 0, clipPath: 'inset(12% 0 0 0)' }, animate: { opacity: 1, clipPath: 'inset(0% 0 0 0)', transitionEnd: { clipPath: 'none' } }, exit: { opacity: 0 } }}>
                        {view}
                    </PageSwap>
                </main>
                <Footer />
            </div>
        </div>
    );
}

/* ---------------- Home ---------------- */

function Hero() {
    const ref = useRef<HTMLElement>(null);
    // The stage introduces the three pillars in turn until a visitor picks one.
    const show = usePresentation(ref, pillars.length);
    const pillar = pillars[show.index].key;
    const setPillar = (key: Pillar) => show.choose(pillars.findIndex((p) => p.key === key));
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
    const drift = useTransform(scrollYProgress, [0, 1], [0, -90]);
    const sink = useTransform(scrollYProgress, [0, 1], [0, 60]);

    return (
        <section className="a-hero" data-pillar={pillar} ref={ref} data-anchor>
            <span className="a-ground" data-flip="box" aria-hidden />
            <motion.h1 className="a-name" style={{ x: drift }}>
                <motion.span initial={{ y: '40%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}><span data-flip="move">{person.first}</span></motion.span>{' '}
                <motion.span initial={{ y: '40%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8, delay: 0.09, ease: [0.22, 1, 0.36, 1] }}><span data-flip="move">{person.last}</span></motion.span>
            </motion.h1>

            {/* The figure moves when the pillar changes (Motion) and when the mode changes (the engine). */}
            <motion.div className="a-figure" layout layoutDependency={pillar} transition={{ type: 'spring', stiffness: 120, damping: 20 }} style={{ y: sink }}>
                <div className="a-figure-box" data-flip="box">
                    <Cast pillar={pillar} reduced={show.reduced} />
                </div>
                {show.reduced ? null : (
                    <button type="button" className="a-cast-play" onClick={show.toggle} aria-label={show.playing ? 'Pause the introduction' : 'Play the introduction'}>
                        {show.playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
                    </button>
                )}
            </motion.div>

            <div className="a-lede" data-flip="move">
                <p>{person.line}</p>
                <p className="a-seeking">{person.seeking}</p>
                <div className="a-actions">
                    <a className="btn-primary" href={go('/projects')}>See the work <ArrowRight size={17} aria-hidden /></a>
                    <a className="btn-line" href={go('/contact')}>Get in touch</a>
                    <a className="btn-text" href={person.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={15} aria-hidden /></a>
                </div>
            </div>

            <div className="a-feature" data-flip="move" aria-live="polite">
                <AnimatePresence mode="wait" initial={false}>
                    <motion.div key={pillar} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
                        {pillar === 'software' ? (
                            <a href={go(`/projects/${projects[0].slug}`)}>
                                <small>Featured</small>
                                <strong>{projects[0].title}</strong>
                                <span>3rd place, ITU AI for Good <ArrowRight size={14} aria-hidden /></span>
                            </a>
                        ) : pillar === 'data' ? (
                            <div>
                                <small>Working with</small>
                                <p className="a-tools">{skills.find((g) => g.group === 'Machine learning')!.items.map((tool, i) => <motion.b key={tool} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.06 * i }}><ToolMark name={tool} />{tool}</motion.b>)}</p>
                            </div>
                        ) : (
                            <a href={go('/research')}>
                                <small>Investigating</small>
                                <strong>Credit scoring that counts what a wrong prediction costs, and research with the MLNS² team.</strong>
                                <span>All research <ArrowRight size={14} aria-hidden /></span>
                            </a>
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>

            <div className="a-switch" role="tablist" aria-label="Three kinds of work">
                {pillars.map((p) => (
                    <button key={p.key} type="button" role="tab" aria-selected={pillar === p.key} data-pillar={p.key} onClick={() => setPillar(p.key)} onPointerEnter={(e) => e.pointerType === 'mouse' && setPillar(p.key)} data-flip="move">
                        {pillar === p.key ? (
                            <motion.i layoutId="a-light" layoutDependency={pillar} data-timed={show.playing}>
                                {show.playing ? <b key={p.key} data-running={show.running} onAnimationEnd={show.next} /> : null}
                            </motion.i>
                        ) : null}
                        <span>{p.number}</span>
                        <b>{p.title}</b>
                        <em>{p.verbs}</em>
                    </button>
                ))}
            </div>
            <a className="a-more" href={go()} onClick={(e) => { e.preventDefault(); scrollBy({ top: innerHeight * 0.85, behavior: 'smooth' }); }} data-flip="move">
                Scroll <ArrowDown size={14} aria-hidden />
            </a>
        </section>
    );
}

function LitWord({ word, range, progress }: { word: string; range: [number, number]; progress: MotionValue<number> }) {
    const opacity = useTransform(progress, range, [0.14, 1]);
    return <motion.span className="w" style={{ opacity }} data-flip="move">{word}</motion.span>;
}

/** The positioning sentence lights up word by word as it is read. */
function Statement() {
    const ref = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.45'] });
    const words = 'I build software, work with data, and investigate the questions behind both.'.split(' ');
    return (
        <section className="a-statement" data-anchor>
            <div ref={ref} className="wrap">
                <p aria-label={person.line}>
                    {words.map((w, i) => <Fragment key={i}><LitWord word={w} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} />{' '}</Fragment>)}
                </p>
            </div>
        </section>
    );
}

function Scenes() {
    const [lead, ...others] = projects;
    const rest = others.slice(0, 3);
    const reduced = useReducedMotion();
    const [play, setPlay] = useState(!reduced);
    return (
        <section className="a-scenes wrap">
            <header className="a-head" data-anchor>
                <h2><Words text="Selected work" /></h2>
                <div className="a-head-actions" data-flip="move">
                    <button type="button" className="a-play" onClick={() => setPlay(!play)}>{play ? <Pause size={15} aria-hidden /> : <Play size={15} aria-hidden />}{play ? 'Pause animations' : 'Play animations'}</button>
                    <a className="btn-text" href={go('/projects')}>All projects <ArrowRight size={15} aria-hidden /></a>
                </div>
            </header>
            <article className="a-scene" data-group>
                <span className="a-scene-ground" data-flip="box" aria-hidden />
                <div className="a-scene-text">
                    <p className="a-meta" data-flip="move">{meta(lead)}</p>
                    <h3><a href={go(`/projects/${lead.slug}`)}><Words text={lead.title} /></a></h3>
                    <p data-flip="move">{lead.summary}</p>
                    <a className="a-open" href={go(`/projects/${lead.slug}`)} data-flip="move">Open the project <ArrowRight size={16} aria-hidden /></a>
                </div>
                <a className="a-scene-link" href={go(`/projects/${lead.slug}`)} tabIndex={-1} aria-hidden><LivingCover project={lead} play={play} /></a>
            </article>
            <ul className="a-rest">
                {rest.map((p, i) => (
                    <motion.li key={p.slug} initial={{ opacity: 0, y: 48 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }} data-group data-anchor>
                        <a href={go(`/projects/${p.slug}`)}>
                            <LivingCover project={p} play={play} />
                            <span className="a-meta" data-flip="move">{meta(p)}</span>
                            <h3 data-flip="move">{p.title}</h3>
                        </a>
                    </motion.li>
                ))}
            </ul>
        </section>
    );
}

function ResearchPhoto() {
    return (
        <figure className="a-research-photo wrap">
            <img src={photos.slide.src} alt={photos.slide.alt} />
            <figcaption>{photos.slide.caption}</figcaption>
        </figure>
    );
}

function ResearchChapter() {
    const { entries, where } = useResearch();
    return (
        <section className="a-chapter" data-anchor>
            <span className="a-chapter-ground" data-flip="box" aria-hidden />
            <div className="wrap">
                <p className="a-meta" data-flip="move">Research</p>
                <h2><Words text="Questions, in more than one place." /></h2>
                <ul className="a-chapter-list">
                    {entries.map((r) => (
                        <li key={r.slug} data-group>
                            <a href={go(`/research/${r.slug}`)}>
                                <strong data-flip="move">{r.short}</strong>
                                <span data-flip="move">{r.nature} · {where(r).map((o) => o.name).join(', ')}</span>
                                <small data-flip="move">{r.status} · {periodOf(r)}</small>
                            </a>
                        </li>
                    ))}
                </ul>
                <a className="btn-line" href={go('/research')} data-flip="move">All research <ArrowRight size={16} aria-hidden /></a>
            </div>
        </section>
    );
}

function Toolbox() {
    return (
        <section className="a-toolbox wrap">
            <header className="a-head" data-anchor><h2><Words text="Toolbox" /></h2></header>
            {skills.map((g) => (
                <div key={g.group} data-group data-anchor data-spot={g.pillar}>
                    <h3 data-flip="move">{g.group}</h3>
                    <ul>
                        {g.items.map((s, i) => (
                            <motion.li key={s} whileHover={{ y: -4 }} data-flip="move">
                                {/* Each comes on stage in turn, the first time the row is seen. */}
                                <motion.span className="a-entrance" initial={{ scale: 0.3, rotate: -40, opacity: 0 }} whileInView={{ scale: 1, rotate: 0, opacity: 1 }} viewport={{ once: true, amount: 0.6 }} transition={{ type: 'spring', stiffness: 320, damping: 20, delay: 0.05 * i }}>
                                    <ToolMark name={s} />
                                </motion.span>
                                {s}
                            </motion.li>
                        ))}
                    </ul>
                </div>
            ))}
        </section>
    );
}

/** The first three certificates, fanned. Images are still to come, so each shows its title. */
function CertificateFan() {
    return (
        <div className="a-slots" aria-hidden>
            {[-9, 0, 9].map((turn, i) => (
                <motion.span key={turn} initial={{ rotate: 0, y: 30, opacity: 0 }} whileInView={{ rotate: turn, y: Math.abs(turn) * 1.4, opacity: 1 }} viewport={{ once: true }} whileHover={{ y: -12 }} transition={{ type: 'spring', stiffness: 160, damping: 18, delay: i * 0.08 }}>
                    <b>{certifications[i].title}</b>
                    <small>{certifications[i].topic}</small>
                </motion.span>
            ))}
        </div>
    );
}

function CertificateCard({ item }: { item: Certification }) {
    return (
        <li data-group data-anchor>
            <a href={item.url} target="_blank" rel="noreferrer">
                <div className="a-cert-image"><div data-flip="box"><small>{item.kind}</small><span>{item.title}</span><em>{item.topic}</em></div></div>
                <h2 data-flip="move">{item.title}</h2>
                {item.issuer ? <p data-flip="move">{item.issuer} · {item.date}</p> : null}
                <p className="a-meta" data-flip="move">View certificate <ArrowUpRight size={13} aria-hidden /></p>
            </a>
        </li>
    );
}

function Results({ full = false }: { full?: boolean }) {
    return (
        <ol className="a-awards">
            {achievements.map((a: Achievement) => (
                <li key={a.title} data-anchor data-group>
                    <p className="a-rank" data-flip="move">{a.place}<sup>{a.suffix}</sup></p>
                    <div>
                        <h3 data-flip="move">{a.title}</h3>
                        <p data-flip="move">{a.field[0].toUpperCase() + a.field.slice(1)} · {a.date}</p>
                        {full ? (
                            <>
                                <p data-flip="move">{a.detail} Organised by {a.issuer}.</p>
                                <p className="a-links" data-flip="move">{a.links.map((l) => <a key={l.url} className="btn-text" href={l.url} target="_blank" rel="noreferrer">{l.label} <ArrowUpRight size={14} aria-hidden /></a>)}</p>
                            </>
                        ) : null}
                    </div>
                </li>
            ))}
        </ol>
    );
}

function Community() {
    return (
        <ul className="a-community">
            {community.map((c) => (
                <li key={c.role + c.what} data-group data-anchor>
                    <h3 data-flip="move">{c.role}</h3>
                    <p data-flip="move">{c.what} {c.url ? <a href={c.url} target="_blank" rel="noreferrer" aria-label={`Link for ${c.what}`}>↗</a> : null}</p>
                    <span className="a-when" data-flip="move">{c.when}</span>
                </li>
            ))}
        </ul>
    );
}

function CallToAction({ full = false }: { full?: boolean }) {
    return (
        <section className="a-cta wrap" data-full={full} data-anchor>
            <h2><Words text="Let’s build something worth questioning." /></h2>
            {full ? <p className="a-cta-note" data-flip="move">{person.seeking}.</p> : null}
            <div className="a-actions" data-flip="move">
                <a className="btn-primary" href={go('/contact')}>Start a conversation <ArrowRight size={17} aria-hidden /></a>
                <a className="btn-line" href={person.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={15} aria-hidden /></a>
            </div>
        </section>
    );
}

function HomePage() {
    return (
        <>
            <Hero />
            <Statement />
            <Scenes />
            <section className="a-about wrap" data-anchor>
                <div className="a-about-photo"><div data-flip="box"><img src={photos.smile.src} alt={photos.smile.alt} /></div></div>
                <Reveal className="a-about-text">
                    <h2><Words text="Student, developer, researcher" /></h2>
                    <p data-flip="move">{person.profile}</p>
                    <a className="btn-text" href={go('/about')} data-flip="move">More about me <ArrowRight size={15} aria-hidden /></a>
                </Reveal>
            </section>
            <PathPair />
            <ResearchChapter />
            <section className="a-block wrap">
                <header className="a-head" data-anchor><h2><Words text="Placed in competition" /></h2><a className="btn-text" href={go('/achievements')} data-flip="move">Achievements <ArrowRight size={15} aria-hidden /></a></header>
                <Results />
            </section>
            <section className="a-certs wrap" data-anchor>
                <div>
                    <h2><Words text="Certifications" /></h2>
                    <p data-flip="move">Five certificates, from generative AI to data integration and analysis with SQL and R.</p>
                    <a className="btn-text" href={go('/certifications')} data-flip="move">All certificates <ArrowRight size={15} aria-hidden /></a>
                </div>
                <CertificateFan />
            </section>
            <CallToAction full />
        </>
    );
}

/* ---------------- Other pages ---------------- */

function Head({ title, intro }: { title: string; intro: string }) {
    return (
        <header className="a-title wrap" data-anchor>
            <h1><Words text={title} /></h1>
            <p data-flip="move">{intro}</p>
        </header>
    );
}

function About() {
    return (
        <>
            <Head title="About me." intro={person.profile} />
            <section className="a-bio wrap">
                <Curtains />
                <div className="a-bio-text">
                    {pillars.map((p) => (
                        <Reveal key={p.key}>
                            <div className="a-bio-row" data-anchor data-group>
                                <span data-flip="move">{p.number}</span>
                                <div><h2 data-flip="move">{p.title}</h2><p data-flip="move">{p.summary}</p></div>
                            </div>
                        </Reveal>
                    ))}
                    <Reveal>
                        <div className="a-how" data-anchor data-group>
                            <h2 data-flip="move">How I work</h2>
                            <p data-flip="move">{person.strengths}</p>
                            <blockquote data-flip="move">{person.motto}</blockquote>
                            <p data-flip="move">{person.seeking}. {person.languages}.</p>
                        </div>
                    </Reveal>
                </div>
            </section>
            <Story />
            <PathPair />
            <section className="wrap a-block"><header className="a-head" data-anchor><h2><Words text="Community" /></h2></header><Community /></section>
            <CallToAction />
        </>
    );
}

function Projects() {
    const [filter, setFilter] = useState<'all' | Pillar>('all');
    const [query, setQuery] = useState('');
    const [hover, setHover] = useState<Project | null>(null);
    const x = useSpring(useMotionValue(0), { stiffness: 260, damping: 28 });
    const y = useSpring(useMotionValue(0), { stiffness: 260, damping: 28 });
    const shown = projects.filter((p) => (filter === 'all' || p.pillars.includes(filter)) && `${p.title} ${p.summary} ${p.skills.join(' ')}`.toLowerCase().includes(query.toLowerCase()));

    return (
        <>
            <Head title="Work" intro="Software and data projects, from competition platforms to business applications." />
            <div className="a-filters wrap" data-anchor>
                <div role="group" aria-label="Filter by kind of work">
                    {(['all', 'software', 'data', 'research'] as const).map((f) => (
                        <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} data-flip="move">
                            {filter === f ? <motion.i layoutId="a-filter" layoutDependency={filter} /> : null}
                            <span>{f === 'all' ? 'Everything' : pillars.find((p) => p.key === f)!.short}</span>
                        </button>
                    ))}
                </div>
                <label className="a-search" data-flip="move"><Search size={16} aria-hidden /><span className="sr">Search projects</span><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" /></label>
            </div>
            <ul className="a-index wrap" onPointerMove={(e) => { x.set(e.clientX + 28); y.set(e.clientY - 90); }} onPointerLeave={() => setHover(null)}>
                <AnimatePresence mode="popLayout" initial={false}>
                    {shown.map((p) => (
                        <motion.li key={p.slug} layout="position" layoutDependency={filter + query} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(p)} data-group>
                            <a href={go(`/projects/${p.slug}`)} data-anchor>
                                <h2><Words text={p.title} /></h2>
                                <span className="a-meta" data-flip="move">{meta(p)}</span>
                                <span className="a-arrow" data-flip="move"><ArrowUpRight size={28} aria-hidden /></span>
                            </a>
                        </motion.li>
                    ))}
                </AnimatePresence>
            </ul>
            {shown.length === 0 ? <p className="a-empty wrap">Nothing matches. <button type="button" onClick={() => { setFilter('all'); setQuery(''); }}>Show everything</button></p> : null}
            <AnimatePresence>
                {hover ? (
                    <motion.div className="a-peek" style={{ x, y }} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }} aria-hidden>
                        <LivingCover project={hover} />
                        <p>{hover.summary}</p>
                    </motion.div>
                ) : null}
            </AnimatePresence>
            <CallToAction />
        </>
    );
}

function Detail({ slug }: { slug: string }) {
    const project = projects.find((p) => p.slug === slug) ?? projects[0];
    const next = projects[(projects.indexOf(project) + 1) % projects.length];
    const facts = [['Type', project.type], ['When', project.when], ['Kind of work', project.pillars.map((k) => pillars.find((p) => p.key === k)!.short).join(' · ')], ['Tools', project.skills.length ? <ToolTags names={project.skills} /> : '']].filter(([, v]) => v) as [string, ReactNode][];
    return (
        <article className="a-detail">
            <header className="a-detail-head wrap" data-anchor>
                <a className="btn-text" href={go('/projects')} data-flip="move">← All work</a>
                <h1><Words text={project.title} /></h1>
                <p data-flip="move">{project.summary}</p>
                {project.links.length ? <p className="a-links" data-flip="move">{project.links.map((l) => <a key={l.url} className="btn-line" href={l.url} target="_blank" rel="noreferrer">{l.label} <ArrowUpRight size={15} aria-hidden /></a>)}</p> : null}
            </header>
            <div className="a-detail-cover wrap" data-anchor><LivingCover project={project} /></div>
            <div className="a-detail-grid wrap">
                <dl className="a-facts">
                    {facts.map(([k, v]) => <div key={k} data-flip="move"><dt>{k}</dt><dd>{v}</dd></div>)}
                </dl>
                <div className="a-parts">
                    {project.points.length ? (
                        <Reveal>
                            <section data-anchor data-group>
                                <h2 data-flip="move">What was done</h2>
                                <ul className="a-points">{project.points.map((t) => <li key={t} data-flip="move">{t}</li>)}</ul>
                            </section>
                        </Reveal>
                    ) : null}
                    <Reveal>
                        <section data-anchor data-group>
                            <h2 data-flip="move">The story</h2>
                            <p className="a-todo" data-flip="move">[To be written: the problem, your own part, and the choices behind it.]</p>
                        </section>
                    </Reveal>
                </div>
            </div>
            <a className="a-next wrap" href={go(`/projects/${next.slug}`)} data-anchor>
                <small data-flip="move">Next project</small>
                <strong><Words text={next.title} /></strong>
            </a>
        </article>
    );
}

function Certifications() {
    const topics = ['All', ...new Set(certifications.map((c) => c.topic))];
    const [topic, setTopic] = useState('All');
    return (
        <>
            <Head title="Certifications" intro="Each one opens the certificate itself." />
            <div className="a-filters wrap" data-anchor>
                <div role="group" aria-label="Filter by subject">
                    {topics.map((t) => (
                        <button key={t} type="button" aria-pressed={topic === t} onClick={() => setTopic(t)} data-flip="move">
                            {topic === t ? <motion.i layoutId="a-topic" layoutDependency={topic} /> : null}
                            <span>{t}</span>
                        </button>
                    ))}
                </div>
            </div>
            <ul className="a-gallery wrap">
                {certifications.filter((c) => topic === 'All' || c.topic === topic).map((c) => <CertificateCard key={c.id} item={c} />)}
            </ul>
            <CallToAction />
        </>
    );
}

function Achievements() {
    return (
        <>
            <Head title="Recognition" intro="Competition results, and the community work around them." />
            <section className="wrap a-block"><Results full /></section>
            <section className="wrap a-block"><header className="a-head" data-anchor><h2><Words text="Community" /></h2></header><Community /></section>
            <CallToAction />
        </>
    );
}

function Contact() {
    const form = useContactForm();
    return (
        <section className="a-contact wrap" data-anchor>
            <div>
                <h1><Words text="Say hello." /></h1>
                <p data-flip="move">An internship, a position, a project or a research question: write and tell me about it.</p>
                <ul data-flip="move">
                    <li><a href={person.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={15} aria-hidden /></a></li>
                    <li><a href={person.linkedin} target="_blank" rel="noreferrer">LinkedIn <ArrowUpRight size={15} aria-hidden /></a></li>
                    <li>{person.location}</li>
                </ul>
            </div>
            <form onSubmit={form.submit} noValidate>
                <Field label="Your name" name="name" form={form} />
                <Field label="Email address" name="email" type="email" form={form} />
                <Field label="Your message" name="message" rows={5} form={form} />
                <SendButton state={form.state} />
            </form>
        </section>
    );
}

function Footer() {
    return (
        <footer className="a-foot" data-anchor>
            <p className="a-foot-name" data-flip="move">{person.name}</p>
            <ul>
                {['about', 'projects', 'research', 'certifications', 'contact'].map((s) => <li key={s} data-flip="move"><a href={go(`/${s}`)}>{s[0].toUpperCase() + s.slice(1)}</a></li>)}
                <li data-flip="move"><a href={person.github} target="_blank" rel="noreferrer">GitHub ↗</a></li>
                <li data-flip="move"><a href={person.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a></li>
            </ul>
            <p data-flip="move">{person.location}</p>
        </footer>
    );
}
