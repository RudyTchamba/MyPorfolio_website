import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowDown, ArrowRight, ArrowUpRight, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import Admin from '../shared/Admin';
import { achievements, certifications, community, meta, person, pillars, projects, skills, type Pillar } from '../shared/content';
import { Field, SendButton, useContactForm } from '../shared/forms';
import { useResearch } from '../shared/research';
import { PageSwap, SiteNav } from '../shared/site';
import { Reveal, useNavMode, Words } from '../shared/ui';
import { Essay } from './essay';
import { HomePair, Journey } from './journey';
import { Stroke } from './marker';
import { Story } from './story';
import { photos } from '../shared/photos';
import { AffiliationFile, ResearchFile, ResearchHome } from './research';
import './index.css';
import { ToolMark, ToolTags } from '../shared/tools';
import './flow.css';

const go = (path = '') => `#/c${path}`;

type Row = { key: string; title: string; summary: string; kind: string; pillars: Pillar[]; href: string };

/** Everything that counts as work, in one list. The pillars are columns, not separate sections. */
const PROJECT_ROWS: Row[] = projects.map((p) => ({ key: p.slug, title: p.title, summary: p.summary, kind: meta(p), pillars: p.pillars, href: `/projects/${p.slug}` }));

function useWork(): Row[] {
    const { entries } = useResearch();
    return [
        ...PROJECT_ROWS,
        ...entries.map((r) => ({ key: r.slug, title: r.short, summary: r.summary, kind: `${r.nature} · ${r.status}`, pillars: r.pillars, href: `/research/${r.slug}` })),
    ];
}

export default function Index({ route }: { route: string[] }) {
    const { mode, toggle } = useNavMode();
    const [page = 'home', item, sub] = route;
    if (page === 'admin') return <Admin variant="c" route={route.slice(1)} />;
    const view = {
        home: <HomePage />, about: <About />, projects: item ? <CaseFile slug={item} /> : <Projects />,
        experience: <JourneyPage start={item === 'education' ? 'education' : 'experience'} />, education: <JourneyPage start="education" />,
        research: item === 'at' ? <AffiliationFile id={sub} /> : item ? <ResearchFile slug={item} /> : <ResearchHome />, certifications: <Certifications />, achievements: <Achievements />, contact: <Contact />,
    }[page] ?? <HomePage />;

    return (
        <div className="c" data-page={page}>
            <SiteNav base="c" section={page === 'education' ? 'experience' : page} mode={mode} toggle={toggle} />
            {/* One portrait for the whole site: large on the home page, or carried in the side column. */}
            <a className="c-portrait" href={go('/about')} data-flip="box" aria-label={`About ${person.first}`}>
                <img src={person.portrait} alt={`${person.name}, smiling`} />
            </a>
            <div className="shell">
                <main>
                    <PageSwap id={route.join('/') || 'home'} variants={{ initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -12 } }}>
                        {view}
                    </PageSwap>
                </main>
                <footer className="c-foot c-wrap" data-flip="move">
                    <strong>{person.name}</strong>
                    <span>{person.location}</span>
                    <a href={person.github} target="_blank" rel="noreferrer">GitHub ↗</a>
                    <a href={person.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>
                    <a href={go('/contact')}>Contact</a>
                </footer>
            </div>
        </div>
    );
}

/* ---------------- The index ---------------- */

function Matrix({ rows }: { rows: Row[] }) {
    const [lead, setLead] = useState<Pillar | null>(null);
    const [pinned, setPinned] = useState<Pillar | null>(null);
    const [open, setOpen] = useState<string | null>(null);
    const focus = lead ?? pinned;
    // Ordering by a column only moves rows; nothing is ever removed.
    const ordered = focus ? [...rows].sort((a, b) => Number(b.pillars.includes(focus)) - Number(a.pillars.includes(focus))) : rows;

    return (
        <div className="c-matrix" data-focus={focus ?? ''} onPointerLeave={() => setLead(null)}>
            <div className="c-matrix-head" data-flip="move">
                <span>Work</span>
                {pillars.map((p) => (
                    <button key={p.key} type="button" data-on={focus === p.key} aria-pressed={pinned === p.key} title={`Bring ${p.title} to the top`}
                        onClick={() => setPinned(pinned === p.key ? null : p.key)} onPointerEnter={(e) => e.pointerType === 'mouse' && setLead(p.key)}>
                        <b>{p.short}</b><small>{rows.filter((r) => r.pillars.includes(p.key)).length}</small>
                    </button>
                ))}
            </div>
            <ul>
                {ordered.map((row) => (
                    <motion.li key={row.key} layout="position" layoutDependency={`${focus}${open}`} transition={{ type: 'spring', stiffness: 420, damping: 40 }} data-dim={!!focus && !row.pillars.includes(focus)} data-open={open === row.key} data-group>
                        <button type="button" className="c-row" aria-expanded={open === row.key} onClick={() => setOpen(open === row.key ? null : row.key)}>
                            <span className="c-row-title" data-flip="move">
                                <Plus size={17} aria-hidden />
                                <span><b>{row.title}</b><small>{row.kind}</small></span>
                            </span>
                            {pillars.map((p) => (
                                <span key={p.key} className="c-mark" data-col={p.key} data-has={row.pillars.includes(p.key)} data-flip="move">
                                    <i /><em>{row.pillars.includes(p.key) ? p.short : ''}</em>
                                </span>
                            ))}
                        </button>
                        <AnimatePresence initial={false}>
                            {open === row.key ? (
                                <motion.div className="c-row-more" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}>
                                    <div>
                                        <p>{row.summary}</p>
                                        <a className="c-go" href={go(row.href)}>Open the file <ArrowRight size={15} aria-hidden /></a>
                                    </div>
                                </motion.div>
                            ) : null}
                        </AnimatePresence>
                    </motion.li>
                ))}
            </ul>
        </div>
    );
}

/* ---------------- Home ---------------- */

function HomePage() {
    const work = useWork();
    const now = [
        { label: 'Looking for', text: 'A graduation internship or a full-time position', href: '/contact' },
        { label: 'Researching', text: 'Cost-sensitive credit scoring, and work with the MLNS² team', href: '/research' },
        { label: 'Recognised', text: '3rd of 6,453, FIFA World Cup 2026 Prediction Challenge', href: '/achievements' },
    ];
    return (
        <>
            <section className="c-hero c-wrap">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
                    <h1 className="c-marked"><Words text={person.name} /><Stroke delay={0.6} /></h1>
                    <p className="c-headline"><Words text="Software engineering," /> <Words text="data science" /> <Words text="and research." /></p>
                </motion.div>
                <dl className="c-now">
                    {now.map((n, i) => (
                        <motion.div key={n.label} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.08 }}>
                            <dt data-flip="move">{n.label}</dt>
                            <dd data-flip="move"><a href={go(n.href)}>{n.text} <ArrowUpRight size={15} aria-hidden /></a></dd>
                        </motion.div>
                    ))}
                </dl>
                <div className="c-actions" data-flip="move">
                    <a className="btn-primary" href={go('/contact')}>Get in touch</a>
                    <a className="c-go" href={person.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={15} aria-hidden /></a>
                </div>
                {/* With the side rail the portrait moves into it, and these take the stage. */}
                <div className="c-hero-photos">
                    <img className="c-pebble" data-n="0" src={photos.gesture.src} alt={photos.gesture.alt} style={{ objectPosition: photos.gesture.focus }} />
                    <img className="c-pebble" data-n="1" src={photos.conference.src} alt={photos.conference.alt} style={{ objectPosition: photos.conference.focus }} />
                </div>
            </section>

            <div className="c-band">
                <section className="c-wrap c-section">
                    <Head title="Index of work" note="Hover or press a column to bring that kind of work to the top. Open a row to read it." />
                    <Matrix rows={work} />
                </section>
            </div>

            <HomePair />

            <section className="c-wrap c-section">
                <Head title="Tools" link={['About', '/about']} />
                <Toolbox />
            </section>

            <section className="c-wrap c-section c-pair">
                <Reveal className="c-box">
                    <h2>Certifications</h2>
                    <ul className="c-certlist">{certifications.map((c) => <li key={c.id}>{c.title}</li>)}</ul>
                    <a className="c-go" href={go('/certifications')}>View the certificates <ArrowRight size={15} aria-hidden /></a>
                </Reveal>
                <Reveal className="c-box c-box-strong" delay={0.08}>
                    <img className="c-pebble" src={photos.laptop.src} alt={photos.laptop.alt} style={{ objectPosition: '55% 10%' }} />
                    <h2>Have something to build or investigate?</h2>
                    <a className="btn-primary" href={go('/contact')}>Write to me <ArrowRight size={16} aria-hidden /></a>
                </Reveal>
            </section>
        </>
    );
}

function Head({ title, note, link }: { title: string; note?: string; link?: [string, string] }) {
    return (
        <header className="c-head" data-flip="move">
            <h2 className="c-marked">{title}<Stroke variant={title.length} /></h2>
            {note ? <p>{note}</p> : null}
            {link ? <a className="c-go" href={go(link[1])}>{link[0]} <ArrowRight size={15} aria-hidden /></a> : null}
        </header>
    );
}

function Toolbox() {
    return (
        <div className="c-toolbox">
            {skills.map((g) => (
                <div key={g.group} data-group>
                    <h3 data-flip="move">{g.group}</h3>
                    <ul>{g.items.map((t) => <li key={t} data-flip="move"><ToolMark name={t} /><span>{t}</span></li>)}</ul>
                </div>
            ))}
        </div>
    );
}

/* ---------------- Inner pages ---------------- */

function Title({ title, lead }: { title: string; lead: string }) {
    return (
        <header className="c-title c-wrap">
            <h1 className="c-marked"><Words text={title} /><Stroke variant={title.length} delay={0.45} /></h1>
            <p data-flip="move">{lead}</p>
        </header>
    );
}

function Projects() {
    const [query, setQuery] = useState('');
    const work = useWork();
    const rows = work.filter((r) => `${r.title} ${r.summary} ${r.kind}`.toLowerCase().includes(query.toLowerCase()));
    return (
        <>
            <Title title="Projects" lead="Projects and research in one index, marked by the kind of work each involves." />
            <div className="c-wrap c-section">
                <label className="c-search" data-flip="move"><Search size={17} aria-hidden /><input type="search" placeholder="Search the index" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search projects" /></label>
                {rows.length ? <Matrix rows={rows} /> : <p className="c-empty">Nothing in the index matches “{query}”.</p>}
            </div>
        </>
    );
}

function CaseFile({ slug }: { slug: string }) {
    const i = projects.findIndex((p) => p.slug === slug);
    const p = projects[i] ?? projects[0];
    const next = projects[(Math.max(i, 0) + 1) % projects.length];
    return (
        <article>
            <Title title={p.title} lead={p.summary} />
            <div className="c-wrap c-case">
                <aside className="c-facts" data-flip="move">
                    <dl>
                        <dt>Type</dt><dd>{p.type}</dd>
                        {p.when ? <><dt>When</dt><dd>{p.when}</dd></> : null}
                        <dt>Pillars</dt><dd>{p.pillars.map((k) => <span key={k} className="c-hl">{pillars.find((x) => x.key === k)!.short}</span>)}</dd>
                        {p.skills.length ? <><dt>Built with</dt><dd><ToolTags names={p.skills} /></dd></> : null}
                        {p.links.length ? <><dt>Links</dt>{p.links.map((l) => <dd key={l.url}><a className="c-go" href={l.url} target="_blank" rel="noreferrer">{l.label} <ArrowUpRight size={15} aria-hidden /></a></dd>)}</> : null}
                    </dl>
                </aside>
                <div className="c-case-body">
                    <span className="c-figure" data-flip="box">Screenshot to come</span>
                    {p.points.length ? (
                        <section data-flip="move">
                            <h2><em>01</em>What was done</h2>
                            {p.points.map((t) => <p key={t}>{t}</p>)}
                        </section>
                    ) : null}
                    <section data-flip="move">
                        <h2><em>{p.points.length ? '02' : '01'}</em>The story</h2>
                        <p className="c-todo">[To be written: the problem, your own part, and the choices behind it.]</p>
                    </section>
                    <a className="c-next" href={go(`/projects/${next.slug}`)}><small>Next file</small><strong>{next.title}</strong><ArrowRight aria-hidden /></a>
                </div>
            </div>
        </article>
    );
}

function About() {
    const reduced = useReducedMotion();
    const toStory = () => {
        const story = document.getElementById('c-story');
        story?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
        story?.focus({ preventScroll: true });
    };
    return (
        <>
            <Title title="About" lead={person.now} />
            <div className="c-wrap c-about">
                <p className="c-big" data-flip="move">{person.profile}</p>
                <div data-flip="move">
                    <p>{person.strengths} {person.seeking}.</p>
                    <p>Based in {person.location}. {person.languages}.</p>
                    <p><button type="button" className="c-go" onClick={toStory}>The longer story <ArrowDown size={15} aria-hidden /></button></p>
                </div>
            </div>
            <Essay />
            <div className="c-wrap c-section c-three">
                {pillars.map((p) => (
                    <div key={p.key} className="c-box" data-flip="move" data-anchor>
                        <h2 className="c-marked">{p.title}<Stroke variant={p.title.length} delay={0.2} /></h2>
                        <p>{p.summary}</p>
                        <p className="c-verbs">{p.verbs}</p>
                    </div>
                ))}
            </div>
            <div id="c-story" className="c-band c-story-section" tabIndex={-1}>
                <div className="c-wrap c-section"><Head title="Beyond the CV" note={person.motto} /><Story /></div>
            </div>
            <div className="c-wrap c-section"><Head title="Tools" /><Toolbox /></div>
            <div className="c-wrap c-section"><Head title="Community" /><CommunityTable /></div>
        </>
    );
}

function CommunityTable() {
    return (
        <ul className="c-community">
            {community.map((c) => (
                <li key={c.role + c.what} data-flip="move">
                    <span>{c.when}</span><strong>{c.role}</strong>
                    <p>{c.what} {c.url ? <a href={c.url} target="_blank" rel="noreferrer" aria-label={`Link for ${c.what}`}>↗</a> : null}</p>
                </li>
            ))}
        </ul>
    );
}

function JourneyPage({ start }: { start: 'experience' | 'education' }) {
    return (
        <>
            <Title title="Journey" lead="Professional experience and education, kept apart." />
            <Journey key={start} start={start} />
            <div className="c-wrap c-section"><Head title="Tools" /><Toolbox /></div>
        </>
    );
}

function Certifications() {
    return (
        <>
            <Title title="Certifications" lead="Five certificates. Each card opens the certificate itself." />
            <div className="c-wrap c-section">
                <div className="c-cards">
                    {certifications.map((c, i) => (
                        <motion.a key={c.id} className="c-cert" href={c.url} target="_blank" rel="noreferrer" initial={{ opacity: 0, rotateX: -14, y: 16 }} animate={{ opacity: 1, rotateX: 0, y: 0 }} transition={{ delay: 0.06 * i }} data-group>
                            <div data-flip="box"><span>{c.topic}</span></div>
                            <h2 data-flip="move">{c.title}</h2>
                            <p data-flip="move">{c.kind}</p>
                            {c.issuer ? <p data-flip="move">{c.issuer} · {c.date}</p> : null}
                            <p data-flip="move"><span className="c-hl">View certificate ↗</span></p>
                        </motion.a>
                    ))}
                </div>
            </div>
        </>
    );
}

function Achievements() {
    return (
        <>
            <Title title="Achievements" lead="Competition results and community work." />
            <div className="c-wrap c-section c-results">
                {achievements.map((a) => (
                    <div key={a.title} className="c-achievement" data-flip="move">
                        <b>{a.place}<sup>{a.suffix}</sup></b>
                        <div>
                            <span>{a.date} · {a.field}</span>
                            <h2>{a.title}</h2>
                            <p>{a.detail} Organised by {a.issuer}.</p>
                            <p className="c-links">{a.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer">{l.label} ↗</a>)}</p>
                        </div>
                    </div>
                ))}
            </div>
            <div className="c-wrap c-section"><Head title="Community" /><CommunityTable /></div>
        </>
    );
}

function Contact() {
    const form = useContactForm();
    return (
        <>
            <Title title="Contact" lead="A project, a collaboration or a question about the research." />
            <div className="c-wrap c-contact">
                <dl data-flip="move">
                    <img className="c-pebble c-contact-face" src={photos.shirt.src} alt={photos.shirt.alt} style={{ objectPosition: photos.shirt.focus }} />
                    <dt>Based in</dt><dd>{person.location}</dd>
                    <dt>Code</dt><dd><a href={person.github} target="_blank" rel="noreferrer">github.com/RudyTchamba ↗</a></dd>
                    <dt>Network</dt><dd><a href={person.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a></dd>
                    <dt>Looking for</dt><dd>A graduation internship or a full-time position</dd>
                    <dt>Now</dt><dd>{person.now}</dd>
                </dl>
                <form onSubmit={form.submit} noValidate>
                    <Field form={form} name="name" label="Your name" />
                    <Field form={form} name="email" label="Your email" type="email" />
                    <Field form={form} name="message" label="Message" rows={6} />
                    <SendButton state={form.state} />
                </form>
            </div>
        </>
    );
}
