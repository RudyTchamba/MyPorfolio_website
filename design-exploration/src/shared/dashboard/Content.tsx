/* The editorial half of the Overview. These figures come from the content itself, not from visitors:
   nothing here is demonstration data. */
import { AnimatePresence, motion } from 'motion/react';
import { Plus } from 'lucide-react';
import { clock } from '../analytics/dates';
import { certifications, person } from '../content';
import { setDraft, SINGULAR, useStore, type CollectionKey } from '../store';

const COUNTED: { key: CollectionKey; label: string }[] = [
    { key: 'projects', label: 'Projects' }, { key: 'research', label: 'Research' }, { key: 'publications', label: 'Publications' },
    { key: 'experience', label: 'Experience' }, { key: 'education', label: 'Education' },
    { key: 'certifications', label: 'Certifications' }, { key: 'achievements', label: 'Achievements' },
];

export function ContentOverview({ base }: { base: string }) {
    const { collections, activity } = useStore();
    const drafts = (Object.keys(collections) as CollectionKey[]).flatMap((k) => collections[k].filter((x) => x.draft).map((x) => ({ k, x })));
    const unwritten = collections.research.filter((x) => !x.draft && !x.research?.contribution.length).length;
    const counts = COUNTED.map((c) => ({ ...c, live: collections[c.key].filter((x) => !x.draft).length, draft: collections[c.key].filter((x) => x.draft).length }));
    const most = Math.max(1, ...counts.map((c) => c.live + c.draft));
    const live = counts.reduce((a, c) => a + c.live, 0);
    const notes = [
        { title: 'Check how your photographs are captioned', text: 'Captions describe only what each picture shows. Add the event or place where you know it.', href: `${base}/media`, action: 'Open media' },
        ...(unwritten ? [{ title: 'Research contributions to write', text: `${unwritten} published research ${unwritten === 1 ? 'entry does' : 'entries do'} not yet say what you contributed.`, href: `${base}/research`, action: 'Write them' }] : []),
        { title: 'Projects have no screenshots', text: 'Covers are placeholders until real images are uploaded.', href: `${base}/projects`, action: 'Add images' },
        { title: 'Certificates are incomplete', text: `${certifications.filter((c) => !c.issuer).length} have no issuer or date yet, and none has an image.`, href: `${base}/certifications`, action: 'Complete them' },
    ];

    return (
        <section className="dash-content" aria-labelledby="dash-content-title">
            <header className="dash-divider">
                <h2 id="dash-content-title" tabIndex={-1}>Your content</h2>
                <p>Read from what you have written in the CMS. These are not visitor statistics.</p>
            </header>
            <div className="dash-grid">
                <section className="dash-panel dash-span-7" aria-label="Publication status">
                    <header>
                        <div><h2>Publication status</h2><p>{live} published · {drafts.length} waiting to be published</p></div>
                        <p className="dash-legend"><span><i data-kind="live" />Published</span><span><i data-kind="draft" />Draft</span></p>
                    </header>
                    <ul className="dash-status">
                        {counts.map((c) => (
                            <li key={c.key}>
                                <a href={`${base}/${c.key}`}>{c.label}</a>
                                <span className="dash-stack" aria-hidden><i data-kind="live" style={{ width: `${(c.live / most) * 100}%` }} /><i data-kind="draft" style={{ width: `${(c.draft / most) * 100}%` }} /></span>
                                <span className="dash-status-count"><strong>{c.live}</strong> published{c.draft ? <> · <strong>{c.draft}</strong> draft</> : null}</span>
                            </li>
                        ))}
                    </ul>
                </section>
                <section className="dash-panel dash-span-5" aria-label="Recent activity">
                    <header><div><h2>Recent activity</h2><p>Changes made in this session</p></div></header>
                    {activity.length ? (
                        <ul className="adm-activity">
                            <AnimatePresence initial={false}>
                                {activity.map((a, i) => <motion.li key={`${a.at}-${a.text}-${i}`} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}><span>{a.text}</span><time>{clock(a.at)}</time></motion.li>)}
                            </AnimatePresence>
                        </ul>
                    ) : <p className="adm-muted">Nothing yet in this session. Publish or edit something and it will be listed here.</p>}
                    <h3 className="dash-sub">Quick actions</h3>
                    <ul className="adm-quick">
                        {(['projects', 'certifications', 'publications', 'achievements'] as CollectionKey[]).map((k) => (
                            <li key={k}><a href={`${base}/${k}/new`}><Plus size={15} aria-hidden />New {SINGULAR[k]}</a></li>
                        ))}
                    </ul>
                </section>
                <section className="dash-panel dash-span-12" aria-label="Needs your attention">
                    <header><div><h2>Needs your attention</h2><p>Drafts to publish and gaps to fill</p></div></header>
                    <ul className="adm-queue">
                        <AnimatePresence initial={false}>
                            {drafts.map(({ k, x }) => (
                                <motion.li key={`${k}-${x.id}`} layout exit={{ opacity: 0, x: 40 }}>
                                    <div><a href={`${base}/${k}/${x.id}`}>{x.title}</a><span>Draft {SINGULAR[k]}</span></div>
                                    <button type="button" className="adm-btn" onClick={() => setDraft(k, [x.id], false)}>Publish</button>
                                </motion.li>
                            ))}
                        </AnimatePresence>
                        {notes.map((n) => (
                            <li key={n.title}>
                                <div><strong>{n.title}</strong><span>{n.text}</span></div>
                                <a className="adm-btn" href={n.href}>{n.action}</a>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
            <HomeMap base={base} />
        </section>
    );
}

/** The public homepage, section by section, in the order visitors meet it, with what is missing. */
function HomeMap({ base }: { base: string }) {
    const { collections, blocks } = useStore();
    const describe = (id: string): { state: 'ready' | 'partial' | 'empty'; note: string; href: string } => {
        if (id === 'about') return { state: 'partial', note: 'Story not written', href: `${base}/profile` };
        if (id === 'contact') return { state: 'ready', note: 'Form on', href: `${base}/messages` };
        const keys: CollectionKey[] = id === 'experience' ? ['experience', 'education'] : [id as CollectionKey];
        const items = keys.flatMap((k) => collections[k]);
        const live = items.filter((x) => !x.draft).length, drafts = items.length - live;
        return { state: !live ? 'empty' : drafts ? 'partial' : 'ready', note: !items.length ? 'Nothing yet' : `${live} live${drafts ? ` · ${drafts} draft` : ''}`, href: `${base}/${keys[0]}` };
    };
    return (
        <section className="adm-map">
            <header>
                <h2>Your homepage right now</h2>
                <a className="adm-link" href={`${base}/pages`}>Reorder sections</a>
            </header>
            <ol>
                <li data-state="partial">
                    <a href={`${base}/profile`}><img src={person.portrait} alt="" /><strong>{person.name}</strong><span>Portrait and photographs</span></a>
                </li>
                {blocks.filter((b) => b.visible).map((b) => {
                    const d = describe(b.id);
                    return (
                        <motion.li key={b.id} layout data-state={d.state}>
                            <a href={d.href}><strong>{b.label}</strong><span>{d.note}</span></a>
                        </motion.li>
                    );
                })}
            </ol>
        </section>
    );
}
