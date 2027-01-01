import { motion } from 'motion/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { missingFrom, periodOf, type Organisation, type Output, type Research } from '../shared/content';
import { Drawing, Gloss, useResearch } from '../shared/research';
import { Reveal, Words } from '../shared/ui';
import { ToolTags } from '../shared/tools';
import './research.css';

const go = (path = '') => `#/a${path}`;

const State = ({ entry }: { entry: Research }) => (
    <p className="ar-state" data-flip="move"><em data-status={entry.status}>{entry.status}</em>{entry.nature} · {periodOf(entry)}</p>
);

/** Where, with whom, and what I did: the three things every entry answers first. */
function Context({ entry }: { entry: Research }) {
    const { where } = useResearch();
    const part = entry.contribution.length ? entry.contribution[0] : null;
    return (
        <dl className="ar-who">
            <div data-flip="move"><dt>Where</dt><dd>{where(entry).map((o) => <a key={o.id} href={go(`/research/at/${o.id}`)}>{o.name}</a>)}</dd></div>
            <div data-flip="move"><dt>With</dt><dd>{entry.people.length ? entry.people.map((p) => <span key={p.name}>{p.name}</span>) : <span className="ar-gap">To be added</span>}</dd></div>
            <div data-flip="move"><dt>My part</dt><dd><span className={part ? '' : 'ar-gap'}>{part ?? 'Research contribution to be written'}</span></dd></div>
        </dl>
    );
}

/** Three treatments in turn, so a new entry gets a composition of its own without any design work. */
function Spotlight({ entry, index }: { entry: Research; index: number }) {
    const { where } = useResearch();
    return (
        <article className="ar-spot" data-variant={index % 3} data-anchor data-group>
            <span className="ar-ground" data-flip="box" aria-hidden />
            {index % 3 === 2 ? <span className="ar-mark wrap" aria-hidden>{where(entry)[0]?.name}</span> : null}
            <div className="wrap ar-grid">
                <Reveal className="ar-text">
                    <State entry={entry} />
                    <h2 lang={entry.titleLang} data-long={entry.title.length > 70}><a href={go(`/research/${entry.slug}`)}><Words text={entry.title} /></a></h2>
                    <Gloss entry={entry} />
                    <p data-flip="move">{entry.summary}</p>
                    <Context entry={entry} />
                    <a className="btn-line" href={go(`/research/${entry.slug}`)} data-flip="move">Open this research <ArrowRight size={16} aria-hidden /></a>
                </Reveal>
                {entry.figure ? <div className="ar-figure"><Drawing kind={entry.figure} /></div> : null}
            </div>
        </article>
    );
}

export function ResearchHome() {
    const { entries, organisations, where, outputs, at } = useResearch();
    const places = [...new Map(entries.flatMap((r) => where(r)).map((o) => [o.id, o])).values()];
    return (
        <>
            <header className="ar-head wrap" data-anchor>
                <h1><Words text="Research" /></h1>
                <p data-flip="move">Where I have done research, with whom, and what I did there.</p>
                <ul className="ar-places">
                    {places.map((o, i) => (
                        <motion.li key={o.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 * i }}>
                            <a href={go(`/research/at/${o.id}`)} data-flip="move"><strong>{o.name}</strong><span>{o.kind}</span></a>
                        </motion.li>
                    ))}
                </ul>
            </header>

            {entries.map((r, i) => <Spotlight key={r.slug} entry={r} index={i} />)}

            <section className="ar-affil wrap">
                <header className="a-head" data-anchor><h2><Words text="Affiliations and programmes" /></h2></header>
                <ul>
                    {organisations.map((o) => (
                        <li key={o.id} data-group data-anchor>
                            <a href={go(`/research/at/${o.id}`)}>
                                <small data-flip="move">{o.kind}</small>
                                <strong data-flip="move">{o.name}</strong>
                                <span data-flip="move">{o.relation}{at(o.id).length ? '' : ' · not a research project'}</span>
                                <ArrowUpRight size={22} aria-hidden />
                            </a>
                        </li>
                    ))}
                </ul>
            </section>

            <section className="ar-outputs wrap">
                <header className="a-head" data-anchor><h2><Words text="Scientific contributions" /></h2></header>
                <OutputList outputs={outputs} />
                {outputs.some((o) => o.type === 'Poster' || o.type === 'Publication') ? null : <p className="ar-none" data-flip="move">No poster or publication is listed yet.</p>}
            </section>
        </>
    );
}

function OutputList({ outputs }: { outputs: (Output & { from?: Research })[] }) {
    return (
        <ul className="ar-outlist">
            {outputs.map((o) => (
                <li key={o.title} data-group data-anchor>
                    <em data-flip="move">{o.type}</em>
                    <div>
                        <h3 data-flip="move">{o.title}{o.venue ? <span>, {o.venue}</span> : null}</h3>
                        {o.note ? <p data-flip="move">{o.note}</p> : null}
                        <p className="a-links" data-flip="move">
                            {o.from ? <a className="btn-text" href={go(`/research/${o.from.slug}`)}>From: {o.from.short}</a> : null}
                            {o.url ? <a className="btn-text" href={o.url} target="_blank" rel="noreferrer">{o.urlLabel ?? 'Open'} <ArrowUpRight size={14} aria-hidden /></a> : null}
                        </p>
                    </div>
                </li>
            ))}
        </ul>
    );
}

export function ResearchDetail({ slug }: { slug: string }) {
    const { entries, where } = useResearch();
    const entry = entries.find((r) => r.slug === slug) ?? entries[0];
    if (!entry) return <p className="wrap a-block">No research is published.</p>;
    const next = entries[(entries.indexOf(entry) + 1) % entries.length];
    const gaps = missingFrom(entry);
    const lists: [string, string[]][] = [['Research questions', entry.questions], ['My contribution', entry.contribution], ['What I take part in', entry.activities], ['Methods', entry.methods]];
    return (
        <article className="ar-detail">
            <header className="ar-detail-head" data-anchor>
                <span className="ar-ground" data-flip="box" aria-hidden />
                <div className="wrap">
                    <a className="btn-text" href={go('/research')} data-flip="move">← All research</a>
                    <State entry={entry} />
                    <h1 lang={entry.titleLang} data-long={entry.title.length > 70}><Words text={entry.title} /></h1>
                    <Gloss entry={entry} />
                </div>
            </header>
            <div className="ar-body wrap">
                <aside className="ar-rail">
                    <div data-flip="move"><h2>Where</h2>{where(entry).map((o) => <p key={o.id}><a href={go(`/research/at/${o.id}`)}>{o.name}</a><small>{o.kind} · {o.relation}</small></p>)}</div>
                    <div data-flip="move"><h2>With</h2>{entry.people.length ? entry.people.map((p) => <p key={p.name}>{p.name}<small>{p.role}</small></p>) : <p className="ar-gap">Supervisor and collaborators to be added</p>}</div>
                    {entry.tools.length ? <div data-flip="move"><h2>Tools</h2><ToolTags names={entry.tools} /></div> : null}
                </aside>
                <div className="ar-sections">
                    <p className="ar-lead" data-flip="move">{entry.summary}</p>
                    {entry.context ? <section data-anchor data-group><h2 data-flip="move">Context</h2><p data-flip="move">{entry.context}</p></section> : null}
                    {entry.objective ? <section data-anchor data-group><h2 data-flip="move">Objective</h2><p data-flip="move">{entry.objective}</p></section> : null}
                    {entry.figure ? <div className="ar-inline-figure" data-anchor><Drawing kind={entry.figure} /></div> : null}
                    {lists.filter(([, items]) => items.length).map(([title, items]) => (
                        <Reveal key={title}>
                            <section data-anchor data-group><h2 data-flip="move">{title}</h2><ul className="a-points">{items.map((t) => <li key={t} data-flip="move">{t}</li>)}</ul></section>
                        </Reveal>
                    ))}
                    {entry.outputs.length ? <section data-anchor data-group><h2 data-flip="move">Outputs</h2><OutputList outputs={entry.outputs} /></section> : null}
                    {entry.related.length ? <p className="a-links" data-flip="move">{entry.related.map((r) => <a key={r.path} className="btn-text" href={go(r.path)}>{r.label} <ArrowRight size={15} aria-hidden /></a>)}</p> : null}
                    {gaps.length ? <p className="a-todo" data-flip="move">[Still to be written: {gaps.join(', ')}.]</p> : null}
                </div>
            </div>
            {next && next !== entry ? (
                <a className="a-next wrap" href={go(`/research/${next.slug}`)} data-anchor>
                    <small data-flip="move">Next research</small>
                    <strong><Words text={next.short} /></strong>
                </a>
            ) : null}
        </article>
    );
}

export function Affiliation({ id }: { id: string }) {
    const { org, at, outputs, where } = useResearch();
    const place: Organisation | undefined = org(id);
    if (!place) return <p className="wrap a-block">This affiliation does not exist.</p>;
    const here = at(place.id);
    const made = outputs.filter((o) => o.from && here.includes(o.from));
    return (
        <article className="ar-place">
            <header className="ar-place-head" data-anchor>
                <span className="ar-ground" data-flip="box" aria-hidden />
                <div className="wrap">
                    <a className="btn-text" href={go('/research')} data-flip="move">← All research</a>
                    <p className="ar-state" data-flip="move">{place.kind}</p>
                    <h1><Words text={place.name} /></h1>
                    {place.long ? <p className="ar-long" data-flip="move">{place.long}</p> : null}
                    {place.note ? <p data-flip="move">{place.note}</p> : null}
                </div>
            </header>
            <dl className="ar-facts wrap">
                <div data-flip="move"><dt>My relationship</dt><dd>{place.relation}</dd></div>
                {place.lead ? <div data-flip="move"><dt>Led by</dt><dd>{place.lead}</dd></div> : null}
                {place.url ? <div data-flip="move"><dt>Website</dt><dd><a href={place.url} target="_blank" rel="noreferrer">{place.urlLabel ?? 'Open'} ↗</a></dd></div> : null}
            </dl>
            {place.partners ? (
                <section className="ar-partners wrap" data-anchor>
                    <h2 data-flip="move">Institutions the team names as partners</h2>
                    <ul>{place.partners.map((p) => <li key={p} data-flip="move">{p}</li>)}</ul>
                </section>
            ) : null}
            <section className="ar-here wrap">
                <header className="a-head" data-anchor><h2><Words text="Research here" /></h2></header>
                {here.length ? here.map((r) => (
                    <a key={r.slug} href={go(`/research/${r.slug}`)} data-group data-anchor>
                        <State entry={r} />
                        <strong data-flip="move" lang={r.titleLang}>{r.title}</strong>
                        <span data-flip="move">{[...r.activities, ...r.contribution].slice(0, 2).join(' ') || r.summary}</span>
                        {where(r).length > 1 ? <span data-flip="move">Also: {where(r).filter((o) => o.id !== place.id).map((o) => o.name).join(', ')}</span> : null}
                    </a>
                )) : <p data-flip="move">None. This is part of my training and community work, and is not counted as research.</p>}
            </section>
            {made.length ? <section className="ar-outputs wrap"><header className="a-head" data-anchor><h2><Words text="Outputs from here" /></h2></header><OutputList outputs={made} /></section> : null}
        </article>
    );
}
