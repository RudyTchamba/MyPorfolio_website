import { Eye, Plus, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { missingFrom, ORG_KINDS, OUTPUT_TYPES, periodOf, pillars, type OrgKind, type Output, type Research, type ResearchStatus } from './content';
import { addOrganisation, researchEntry, save, toast, useStore, type Entry } from './store';

const BLANK: Research = {
    slug: '', title: '', short: '', summary: '', nature: '', status: 'Planned', start: '', end: '', context: '', objective: '',
    questions: [], contribution: [], activities: [], methods: [], tools: [], where: [], people: [], outputs: [], related: [], figure: '', draft: true, pillars: ['research'],
};
const NATURES = ['Master’s research', 'Doctoral research', 'Laboratory work', 'Research team', 'Independent project', 'Scientific school project', 'Collaboration'];
const slugOf = (text: string) => text.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'entry';
const unique = (base: string, taken: string[]) => {
    let id = base;
    for (let n = 2; taken.includes(id); n++) id = `${base}-${n}`;
    return id;
};
/** One item a line. Blank lines are dropped when saving, not while typing. */
const lines = (value: string[]) => value.join('\n');
const tidy = (value: string[]) => value.map((v) => v.trim()).filter(Boolean);

/**
 * Research has its own editor: an entry has environments, people and outputs, and needs no degree.
 */
export function ResearchEditor({ entry, preview, onDone, onDelete }: { entry: Entry; preview: boolean; onDone: (id: string) => void; onDelete: () => void }) {
    const { organisations, collections } = useStore();
    const initial: Research = entry.research ? { ...entry.research, title: entry.title, summary: entry.summary } : BLANK;
    const [form, setForm] = useState(initial);
    const [saved, setSaved] = useState(initial);
    const [error, setError] = useState('');
    const [showPreview, setShowPreview] = useState(preview);
    const [place, setPlace] = useState<{ name: string; kind: OrgKind; relation: string } | null>(null);
    const isNew = !entry.id;
    const dirty = JSON.stringify(form) !== JSON.stringify(saved);
    const change = (patch: Partial<Research>) => { setForm((f) => ({ ...f, ...patch })); setError(''); };
    const row = <T,>(list: T[], i: number, patch: Partial<T>) => list.map((x, n) => (n === i ? { ...x, ...patch } : x));
    const text = (key: 'title' | 'short' | 'nature' | 'start' | 'end' | 'summary' | 'context' | 'objective') => ({
        value: form[key], onChange: (e: { target: { value: string } }) => change({ [key]: e.target.value }),
    });
    const list = (key: 'questions' | 'contribution' | 'activities' | 'methods') => ({
        value: lines(form[key]), onChange: (e: { target: { value: string } }) => change({ [key]: e.target.value.split('\n') }),
    });

    const commit = (draft: boolean) => {
        if (!form.title.trim()) return setError('A title is needed before this can be saved.');
        if (!draft && !form.summary.trim()) return setError('A summary is needed before this can be published.');
        const bad = [form.start, form.end].some((v) => v && !/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(v));
        if (bad || (!draft && !form.start)) return setError('Give dates as a year (2026) or a year and month (2026-03). Publishing needs a start date.');
        const slug = entry.id || unique(slugOf(form.short || form.title), collections.research.map((x) => x.id));
        const next: Research = {
            ...form, slug, draft,
            short: form.short.trim() || form.title.trim(), nature: form.nature.trim() || 'Research',
            questions: tidy(form.questions), contribution: tidy(form.contribution), activities: tidy(form.activities), methods: tidy(form.methods), tools: tidy(form.tools),
            people: form.people.filter((p) => p.name.trim()), outputs: form.outputs.filter((o) => o.title.trim()),
        };
        save('research', researchEntry(next));
        setForm(next);
        setSaved(next);
        toast(draft ? 'Draft saved' : 'Published');
        if (isNew) onDone(slug);
    };
    const submit = (e: FormEvent) => { e.preventDefault(); commit(isNew ? true : entry.draft); };
    const createPlace = () => {
        if (!place?.name.trim()) return;
        const id = unique(slugOf(place.name), organisations.map((o) => o.id));
        addOrganisation({ id, name: place.name.trim(), kind: place.kind, relation: place.relation.trim() || 'To be described' });
        change({ where: [...form.where, id] });
        setPlace(null);
    };
    const draft = isNew || entry.draft;
    const gaps = missingFrom(form);

    return (
        <form className="adm-editor" data-preview={showPreview} onSubmit={submit} noValidate>
            <header>
                <h2>{isNew ? 'New research entry' : form.short || form.title || 'Untitled'}</h2>
                <p><span className="adm-status" data-draft={draft}>{draft ? 'Draft' : 'Published'}</span><span className="adm-muted" role="status">{dirty ? 'Unsaved changes' : entry.updated ? 'Saved' : ''}</span></p>
                {error ? <p className="adm-error" role="alert">{error}</p> : null}
            </header>
            <div className="adm-editor-cols">
                <div className="adm-fields">
                    <fieldset>
                        <legend>The entry</legend>
                        <label>Title<input {...text('title')} autoFocus={isNew} /></label>
                        <label>Short title<input {...text('short')} placeholder="For lists and timelines" /></label>
                        <div className="adm-two">
                            <label>Kind of work<input {...text('nature')} list="research-natures" /></label>
                            <label>Status<select value={form.status} onChange={(e) => change({ status: e.target.value as ResearchStatus })}>{(['Planned', 'Ongoing', 'Completed'] as const).map((s) => <option key={s}>{s}</option>)}</select></label>
                            <label>Start<input {...text('start')} placeholder="2026 or 2026-03" inputMode="numeric" /></label>
                            <label>End<input {...text('end')} placeholder="Empty if running" inputMode="numeric" /></label>
                        </div>
                        <datalist id="research-natures">{NATURES.map((n) => <option key={n} value={n} />)}</datalist>
                        <label>Summary<textarea rows={3} {...text('summary')} /></label>
                    </fieldset>

                    <fieldset>
                        <legend>Where it happened</legend>
                        <div className="adm-places">
                            {organisations.map((o) => (
                                <label key={o.id} className="adm-check">
                                    <input type="checkbox" checked={form.where.includes(o.id)} onChange={(e) => change({ where: e.target.checked ? [...form.where, o.id] : form.where.filter((i) => i !== o.id) })} />
                                    <span>{o.name}<small>{o.kind}</small></span>
                                </label>
                            ))}
                        </div>
                        {place ? (
                            <div className="adm-sub">
                                <label>Name<input value={place.name} onChange={(e) => setPlace({ ...place, name: e.target.value })} autoFocus /></label>
                                <label>Kind<select value={place.kind} onChange={(e) => setPlace({ ...place, kind: e.target.value as OrgKind })}>{ORG_KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
                                <label>My relationship<input value={place.relation} onChange={(e) => setPlace({ ...place, relation: e.target.value })} placeholder="Member since 2026" /></label>
                                <div className="adm-actions"><button type="button" className="adm-btn" onClick={createPlace}>Add environment</button><button type="button" className="adm-link" onClick={() => setPlace(null)}>Cancel</button></div>
                            </div>
                        ) : <button type="button" className="adm-btn" onClick={() => setPlace({ name: '', kind: 'Laboratory', relation: '' })}><Plus size={15} aria-hidden />New laboratory, team or programme</button>}
                    </fieldset>

                    <fieldset>
                        <legend>Supervisors and collaborators</legend>
                        {form.people.map((p, i) => (
                            <div key={i} className="adm-repeat">
                                <input aria-label={`Person ${i + 1} name`} placeholder="Name" value={p.name} onChange={(e) => change({ people: row(form.people, i, { name: e.target.value }) })} />
                                <input aria-label={`Person ${i + 1} role`} placeholder="Role" value={p.role} onChange={(e) => change({ people: row(form.people, i, { role: e.target.value }) })} />
                                <button type="button" className="adm-icon" aria-label={`Remove person ${i + 1}`} onClick={() => change({ people: form.people.filter((_, n) => n !== i) })}><X size={15} aria-hidden /></button>
                            </div>
                        ))}
                        <button type="button" className="adm-btn" onClick={() => change({ people: [...form.people, { name: '', role: '' }] })}><Plus size={15} aria-hidden />Add a person</button>
                    </fieldset>

                    <fieldset>
                        <legend>The work</legend>
                        <label>Context or problem<textarea rows={3} {...text('context')} /></label>
                        <label>Objective<textarea rows={2} {...text('objective')} /></label>
                        <label>Research questions, one a line<textarea rows={2} {...list('questions')} /></label>
                        <label>My contribution, one a line<textarea rows={3} {...list('contribution')} /></label>
                        <label>Participation (training, seminars), one a line<textarea rows={2} {...list('activities')} /></label>
                        <label>Methods, one a line<textarea rows={2} {...list('methods')} /></label>
                        <label>Tools, separated by commas<input value={form.tools.join(',')} onChange={(e) => change({ tools: e.target.value.split(',') })} /></label>
                        <div className="adm-places" role="group" aria-label="Pillars">
                            {pillars.map((p) => (
                                <label key={p.key} className="adm-check">
                                    <input type="checkbox" checked={form.pillars.includes(p.key)} onChange={(e) => change({ pillars: e.target.checked ? [...form.pillars, p.key] : form.pillars.filter((i) => i !== p.key) })} />
                                    <span>{p.short}</span>
                                </label>
                            ))}
                        </div>
                    </fieldset>

                    <fieldset>
                        <legend>Outputs</legend>
                        {form.outputs.map((o, i) => {
                            const edit = (patch: Partial<Output>) => change({ outputs: row(form.outputs, i, patch) });
                            return (
                                <div key={i} className="adm-sub">
                                    <label>Type<select value={o.type} onChange={(e) => edit({ type: e.target.value as Output['type'] })}>{OUTPUT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
                                    <label>Output title<input value={o.title} onChange={(e) => edit({ title: e.target.value })} /></label>
                                    <label>Venue<input value={o.venue ?? ''} onChange={(e) => edit({ venue: e.target.value })} /></label>
                                    <label>Link<input type="url" value={o.url ?? ''} onChange={(e) => edit({ url: e.target.value })} /></label>
                                    <button type="button" className="adm-link" onClick={() => change({ outputs: form.outputs.filter((_, n) => n !== i) })}>Remove output</button>
                                </div>
                            );
                        })}
                        <button type="button" className="adm-btn" onClick={() => change({ outputs: [...form.outputs, { type: 'Poster', title: '' }] })}><Plus size={15} aria-hidden />Add an output</button>
                    </fieldset>
                </div>
                {showPreview ? (
                    <aside className="adm-preview" aria-label="Preview">
                        <p className="adm-muted">Preview</p>
                        <div>
                            <small>{[form.nature || 'Kind of work', form.status, periodOf(form)].filter(Boolean).join(' · ')}</small>
                            <h3>{form.title || 'Title'}</h3>
                            <p>{organisations.filter((o) => form.where.includes(o.id)).map((o) => o.name).join(' · ') || 'No environment'}</p>
                            <p>{form.summary || 'Summary'}</p>
                        </div>
                        <p className="adm-muted">{gaps.length ? `Not written yet: ${gaps.join(', ')}. The public page says so.` : 'Every section is filled in.'}</p>
                    </aside>
                ) : null}
            </div>
            <footer>
                {isNew ? null : <button type="button" className="adm-icon adm-danger" aria-label="Delete" onClick={onDelete}><Trash2 size={17} aria-hidden /></button>}
                <button type="button" className="adm-btn" onClick={() => setShowPreview(!showPreview)} aria-pressed={showPreview}><Eye size={15} aria-hidden />Preview</button>
                <span />
                <button type="button" className="adm-btn" onClick={() => commit(true)}>{draft ? 'Save draft' : 'Unpublish'}</button>
                <button type="button" className="adm-btn adm-btn-main" onClick={() => commit(false)}>{draft ? 'Publish' : 'Save'}</button>
            </footer>
        </form>
    );
}
