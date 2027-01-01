import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { missingFrom, periodOf, type Organisation, type Output, type Research } from '../shared/content';
import { RESEARCH_AXIS, span, yearsOf } from '../shared/dates';
import { Drawing, Gloss, useResearch } from '../shared/research';
import { Words } from '../shared/ui';
import { photos } from '../shared/photos';
import { Stroke } from './marker';
import { ToolTags } from '../shared/tools';
import './research.css';

const go = (path = '') => `#/c${path}`;

function Who({ entry }: { entry: Research }) {
    const { where } = useResearch();
    const part = entry.contribution[0];
    return (
        <dl className="cr-who">
            <dt>Where</dt><dd>{where(entry).map((o) => <a key={o.id} href={go(`/research/at/${o.id}`)}>{o.name}</a>)}</dd>
            <dt>With</dt><dd>{entry.people.length ? entry.people.map((p) => p.name).join(', ') : <i>To be added</i>}</dd>
            <dt>My part</dt><dd>{part ?? <i>Research contribution to be written</i>}</dd>
        </dl>
    );
}

export function ResearchHome() {
    const { entries, organisations, where, outputs, at } = useResearch();
    const [selected, setSelected] = useState(entries[0]?.slug);
    const current = entries.find((r) => r.slug === selected) ?? entries[0];
    return (
        <>
            <header className="c-title c-wrap cr-head">
                <h1 className="c-marked"><Words text="Research" /><Stroke delay={0.45} /></h1>
                <p data-flip="move">Where I have done research, with whom, and what I did there.</p>
                <img className="c-pebble" src={photos.gesture.src} alt={photos.gesture.alt} style={{ objectPosition: photos.gesture.focus }} />
            </header>

            <section className="c-wrap c-section cr">
                <div className="cr-board">
                    <div className="cr-lanes">
                        <div className="cr-axis" aria-hidden>{yearsOf(RESEARCH_AXIS).map((y) => <span key={y} data-flip="move">{y}</span>)}</div>
                        <ul>
                            {entries.map((r, i) => (
                                <li key={r.slug} data-current={current?.slug === r.slug} data-group data-anchor>
                                    <button type="button" aria-pressed={current?.slug === r.slug} onClick={() => setSelected(r.slug)} onPointerEnter={(e) => e.pointerType === 'mouse' && setSelected(r.slug)} onFocus={() => setSelected(r.slug)}>
                                        <span className="cr-env" data-flip="move">{where(r).map((o) => o.name).join(' · ')}</span>
                                        <b data-flip="move">{r.short}</b>
                                        <span className="cr-track" aria-hidden><motion.i data-status={r.status} style={span(r.start, r.end, RESEARCH_AXIS)} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.12 * i, duration: 0.7 }} /></span>
                                        <small data-flip="move">{r.nature} · {periodOf(r)} · {r.status}</small>
                                    </button>
                                    {/* On narrow pages each entry carries its own account. */}
                                    <div className="cr-inline">
                                        <p>{r.summary}</p>
                                        <Who entry={r} />
                                        <a className="c-go" href={go(`/research/${r.slug}`)}>Open this research <ArrowRight size={15} aria-hidden /></a>
                                    </div>
                                </li>
                            ))}
                        </ul>
                        <p className="cr-legend" data-flip="move">Where only the year is known, a bar covers the whole year. A fading end means still running.</p>
                    </div>
                    {current ? (
                        <aside className="cr-panel" aria-live="polite">
                            <AnimatePresence mode="wait" initial={false}>
                                <motion.div key={current.slug} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
                                    <h2 lang={current.titleLang}>{current.title}</h2>
                                    <Gloss entry={current} />
                                    <p>{current.summary}</p>
                                    <Who entry={current} />
                                    <Drawing kind={current.figure} />
                                    <a className="btn-primary" href={go(`/research/${current.slug}`)}>Open this research <ArrowRight size={16} aria-hidden /></a>
                                </motion.div>
                            </AnimatePresence>
                        </aside>
                    ) : null}
                </div>
            </section>

            <section className="c-wrap c-section">
                <header className="c-head" data-flip="move"><h2>Affiliations and programmes</h2><p>What I am or was at each, and whether research came of it.</p></header>
                <div className="cr-table" role="table" aria-label="Affiliations">
                    <div role="row" className="cr-thead"><span role="columnheader">Environment</span><span role="columnheader">Kind</span><span role="columnheader">My relationship</span><span role="columnheader">Research</span></div>
                    {organisations.map((o) => (
                        <div role="row" key={o.id} data-group data-anchor>
                            <a role="cell" href={go(`/research/at/${o.id}`)} data-flip="move">{o.name}</a>
                            <span role="cell" data-flip="move">{o.kind}</span>
                            <span role="cell" data-flip="move">{o.relation}</span>
                            <span role="cell" data-flip="move">{at(o.id).length ? at(o.id).map((r) => <a key={r.slug} href={go(`/research/${r.slug}`)}>{r.short}</a>) : <i>Not a research project</i>}</span>
                        </div>
                    ))}
                </div>
            </section>

            <section className="c-wrap c-section">
                <header className="c-head" data-flip="move"><h2>Scientific contributions</h2>{outputs.some((o) => o.type === 'Poster' || o.type === 'Publication') ? null : <p>No poster or publication is listed yet.</p>}</header>
                <Outputs list={outputs} />
            </section>
        </>
    );
}

function Outputs({ list }: { list: (Output & { from?: Research })[] }) {
    return (
        <ul className="cr-outputs">
            {list.map((o) => (
                <li key={o.title} data-group data-anchor>
                    <span data-flip="move">{o.type}</span>
                    <div>
                        <h3 data-flip="move">{o.title}{o.venue ? `, ${o.venue}` : ''}</h3>
                        {o.note ? <p data-flip="move">{o.note}</p> : null}
                        <p className="cr-links" data-flip="move">
                            {o.from ? <a className="c-go" href={go(`/research/${o.from.slug}`)}>From: {o.from.short}</a> : null}
                            {o.url ? <a className="c-go" href={o.url} target="_blank" rel="noreferrer">{o.urlLabel ?? 'Open'} <ArrowUpRight size={14} aria-hidden /></a> : null}
                        </p>
                    </div>
                </li>
            ))}
        </ul>
    );
}

export function ResearchFile({ slug }: { slug: string }) {
    const { entries, where } = useResearch();
    const entry = entries.find((r) => r.slug === slug) ?? entries[0];
    if (!entry) return <p className="c-wrap c-section">No research is published.</p>;
    const next = entries[(entries.indexOf(entry) + 1) % entries.length];
    const gaps = missingFrom(entry);
    const sections: [string, string | string[]][] = [
        ['Context', entry.context], ['Objective', entry.objective], ['Research questions', entry.questions], ['My contribution', entry.contribution],
        ['What I take part in', entry.activities], ['Methods', entry.methods],
    ];
    return (
        <article>
            <header className="c-title c-wrap">
                <p data-flip="move"><a className="c-go" href={go('/research')}>← All research</a></p>
                <h1 className="cr-title" lang={entry.titleLang} data-long={entry.title.length > 70}><Words text={entry.title} /></h1>
                <Gloss entry={entry} />
                <p data-flip="move">{entry.summary}</p>
            </header>
            <div className="c-wrap c-case">
                <aside className="c-facts" data-flip="move">
                    <dl>
                        <dt>Status</dt><dd><span className="c-hl">{entry.status}</span></dd>
                        <dt>Kind of work</dt><dd>{entry.nature}</dd>
                        <dt>Period</dt><dd>{periodOf(entry)}</dd>
                        <dt>Where</dt>{where(entry).map((o) => <dd key={o.id}><a className="c-go" href={go(`/research/at/${o.id}`)}>{o.name}</a><small>{o.relation}</small></dd>)}
                        <dt>With</dt><dd>{entry.people.length ? entry.people.map((p) => `${p.name}, ${p.role.toLowerCase()}`).join('; ') : <i>To be added</i>}</dd>
                        {entry.tools.length ? <><dt>Tools</dt><dd><ToolTags names={entry.tools} /></dd></> : null}
                    </dl>
                </aside>
                <div className="c-case-body">
                    {entry.slug === 'cost-sensitive-credit-scoring' ? <figure className="cr-photo"><img src={photos.slide.src} alt={photos.slide.alt} /><figcaption>{photos.slide.caption}</figcaption></figure> : null}
                    {entry.figure ? <div className="cr-figure" data-anchor><Drawing kind={entry.figure} /></div> : null}
                    {sections.filter(([, v]) => v.length).map(([title, value], n) => (
                        <section key={title} data-flip="move" data-anchor>
                            <h2><em>{String(n + 1).padStart(2, '0')}</em>{title}</h2>
                            {typeof value === 'string' ? <p>{value}</p> : <ul className="cr-points">{value.map((t) => <li key={t}>{t}</li>)}</ul>}
                        </section>
                    ))}
                    {entry.outputs.length ? <section data-anchor><h2 data-flip="move">Outputs</h2><Outputs list={entry.outputs} /></section> : null}
                    {entry.related.map((r) => <a key={r.path} className="c-go" href={go(r.path)} data-flip="move">{r.label} <ArrowRight size={15} aria-hidden /></a>)}
                    {gaps.length ? <p className="c-todo" data-flip="move">[Still to be written: {gaps.join(', ')}.]</p> : null}
                    {next && next !== entry ? <a className="c-next" href={go(`/research/${next.slug}`)}><small>Next research</small><strong>{next.short}</strong><ArrowRight aria-hidden /></a> : null}
                </div>
            </div>
        </article>
    );
}

export function AffiliationFile({ id }: { id: string }) {
    const { org, at, outputs, where } = useResearch();
    const place: Organisation | undefined = org(id);
    if (!place) return <p className="c-wrap c-section">This affiliation does not exist.</p>;
    const here = at(place.id);
    const made = outputs.filter((o) => o.from && here.includes(o.from));
    return (
        <article>
            <header className="c-title c-wrap">
                <p data-flip="move"><a className="c-go" href={go('/research')}>← All research</a></p>
                <h1><Words text={place.name} /></h1>
                {place.long ? <p data-flip="move">{place.long}</p> : null}
                {place.note ? <p data-flip="move">{place.note}</p> : null}
            </header>
            <div className="c-wrap c-case">
                <aside className="c-facts" data-flip="move">
                    <dl>
                        <dt>Kind</dt><dd>{place.kind}</dd>
                        <dt>My relationship</dt><dd><span className="c-hl">{place.relation}</span></dd>
                        {place.lead ? <><dt>Led by</dt><dd>{place.lead}</dd></> : null}
                        {place.url ? <><dt>Website</dt><dd><a className="c-go" href={place.url} target="_blank" rel="noreferrer">{place.urlLabel ?? 'Open'} ↗</a></dd></> : null}
                    </dl>
                </aside>
                <div className="c-case-body">
                    <section data-anchor>
                        <h2 data-flip="move">Research here</h2>
                        {here.length ? here.map((r) => (
                            <a key={r.slug} className="cr-here" href={go(`/research/${r.slug}`)} data-group>
                                <small data-flip="move">{r.nature} · {periodOf(r)} · {r.status}</small>
                                <strong data-flip="move" lang={r.titleLang}>{r.title}</strong>
                                <span data-flip="move">{[...r.activities, ...r.contribution].slice(0, 2).join(' ') || r.summary}</span>
                                {where(r).length > 1 ? <span data-flip="move">Also: {where(r).filter((o) => o.id !== place.id).map((o) => o.name).join(', ')}</span> : null}
                            </a>
                        )) : <p data-flip="move">None. This is part of my training and community work, and is not counted as research.</p>}
                    </section>
                    {place.partners ? (
                        <section data-flip="move" data-anchor>
                            <h2>Institutions the team names as partners</h2>
                            <ul className="cr-partners">{place.partners.map((p) => <li key={p}>{p}</li>)}</ul>
                        </section>
                    ) : null}
                    {made.length ? <section data-anchor><h2 data-flip="move">Outputs from here</h2><Outputs list={made} /></section> : null}
                </div>
            </div>
        </article>
    );
}
