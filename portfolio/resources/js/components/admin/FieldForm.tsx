import { MediaField } from './MediaPicker';
import { SortableList } from './Sortable';
import { emptyRecord, type Errors, type Field, type Options, type Values } from './types';

type Props = { fields: Field[]; values: Values; onChange: (values: Values) => void; errors: Errors; options: Options; prefix?: string };

const PILLARS = [['software', 'Software Engineering'], ['data', 'Data Science & AI'], ['research', 'Research']] as const;

/** Renders the fields declared on the server. Error keys match the server's: "title.en", "items.0.name". */
export function FieldForm({ fields, values, onChange, errors, options, prefix = '' }: Props) {
    const input = (field: Field) => {
        if (field.showIf && values[field.showIf[0]] !== field.showIf[1]) return null;
        return (
            <FieldInput
                key={field.name}
                field={field}
                id={`f-${prefix}${field.name}`.replace(/\./g, '-')}
                path={prefix + field.name}
                value={values[field.name]}
                onChange={(value) => onChange({ ...values, [field.name]: value })}
                errors={errors}
                options={options}
            />
        );
    };
    // Fields that share a group sit together under its name.
    const groups: { name?: string; fields: Field[] }[] = [];
    for (const field of fields) {
        const last = groups.at(-1);
        if (last && last.name === field.group) last.fields.push(field);
        else groups.push({ name: field.group, fields: [field] });
    }
    return (
        <>
            {groups.map((group, i) => (group.name ? (
                <section key={`${group.name}${i}`} className="form-group"><h2>{group.name}</h2>{group.fields.map(input)}</section>
            ) : group.fields.map(input)))}
        </>
    );
}

function FieldInput({ field, id, path, value, onChange, errors, options }: {
    field: Field; id: string; path: string; value: any; onChange: (value: any) => void; errors: Errors; options: Options;
}) {
    const error = errors[path];
    const help = field.help ? <p className="help" id={`${id}-help`}>{field.help}</p> : null;
    const problem = error ? <p className="error" id={`${id}-error`}>{error}</p> : null;
    const aria = (problemKey = path, suffix = '') => ({
        'aria-invalid': !!errors[problemKey],
        'aria-describedby': [field.help ? `${id}-help` : '', errors[problemKey] ? `${id}${suffix}-error` : ''].join(' ').trim() || undefined,
    });
    const star = field.required ? <span aria-hidden="true"> *</span> : null;

    if (field.localized) {
        const Tag = field.type === 'text' ? 'input' : 'textarea';
        return (
            <fieldset className="form-row">
                <legend>{field.label}{star}</legend>
                {help}
                <div className="bilingual">
                    {(['en', 'fr'] as const).map((lang) => (
                        <div key={lang}>
                            <label htmlFor={`${id}-${lang}`}>{field.label} ({lang === 'en' ? 'English' : 'French'})</label>
                            <Tag
                                id={`${id}-${lang}`}
                                lang={lang}
                                rows={field.type === 'markdown' ? 8 : 3}
                                value={value?.[lang] ?? ''}
                                onChange={(e) => onChange({ ...value, [lang]: e.target.value })}
                                {...aria(`${path}.${lang}`, `-${lang}`)}
                            />
                            {errors[`${path}.${lang}`] ? <p className="error" id={`${id}-${lang}-error`}>{errors[`${path}.${lang}`]}</p> : null}
                        </div>
                    ))}
                </div>
                {field.type === 'markdown' ? <p className="help">Formatting: ## heading, **bold**, *italic*, - list, [link](https://…). HTML is removed.</p> : null}
                {problem}
            </fieldset>
        );
    }

    if (field.type === 'boolean') {
        return (
            <div className="form-row">
                <label className="check">
                    <input type="checkbox" id={id} checked={!!value} onChange={(e) => onChange(e.target.checked)} {...aria()} /> {field.label}
                </label>
                {help}{problem}
            </div>
        );
    }

    if (field.type === 'pillars' || field.type === 'relationList') {
        const choices: [string | number, string][] = field.type === 'pillars' ? [...PILLARS].map(([v, l]) => [v, l]) : (options[field.source!] ?? []).map((o) => [o.value, o.label]);
        const selected: (string | number)[] = value ?? [];
        return (
            <fieldset className="form-row">
                <legend>{field.label}</legend>
                {help}
                <div className="checks">
                    {choices.map(([choice, label]) => (
                        <label key={choice} className="check">
                            <input type="checkbox" checked={selected.includes(choice)} onChange={(e) => onChange(e.target.checked ? [...selected, choice] : selected.filter((v) => v !== choice))} />
                            {label}
                        </label>
                    ))}
                    {choices.length === 0 ? <span className="muted">Nothing to choose from yet.</span> : null}
                </div>
                {problem}
            </fieldset>
        );
    }

    if (field.type === 'media') {
        return (
            <fieldset className="form-row">
                <legend>{field.label}</legend>
                {help}
                <MediaField value={value} kind={field.kind!} onChange={onChange} label={field.label} />
                {problem}
            </fieldset>
        );
    }

    if (field.type === 'mediaList') {
        const list: string[] = value ?? [];
        return (
            <fieldset className="form-row">
                <legend>{field.label}</legend>
                {help}
                <SortableList items={list} id={(m) => m} label={(m) => `image ${list.indexOf(m) + 1}`} onReorder={onChange}>
                    {(mediaId, index) => <MediaField value={mediaId} kind="image" label={`${field.label} ${index + 1}`} onChange={(next) => onChange(next ? list.map((m) => (m === mediaId ? next : m)) : list.filter((m) => m !== mediaId))} />}
                </SortableList>
                <MediaField value={null} kind="image" label={`another image`} onChange={(next) => next && !list.includes(next) && onChange([...list, next])} />
                {problem}
            </fieldset>
        );
    }

    if (field.type === 'list') {
        const list: Values[] = value ?? [];
        const keys = list.map((_, i) => i);
        return (
            <fieldset className="form-row">
                <legend>{field.label}</legend>
                {help}
                <SortableList items={keys} id={(i) => i + 1} label={(i) => `${field.item} ${i + 1}`} onReorder={(order) => onChange(order.map((i) => list[i]))}>
                    {(i) => (
                        <div className="nested">
                            <FieldForm fields={field.fields!} values={list[i]} errors={errors} options={options} prefix={`${path}.${i}.`} onChange={(next) => onChange(list.map((v, j) => (j === i ? next : v)))} />
                            <button type="button" className="btn quiet" onClick={() => onChange(list.filter((_, j) => j !== i))}>Remove {field.item}</button>
                        </div>
                    )}
                </SortableList>
                {list.length < (field.max ?? 30) ? <button type="button" className="btn" onClick={() => onChange([...list, emptyRecord(field.fields!)])}>Add {field.item}</button> : null}
                {problem}
            </fieldset>
        );
    }

    return (
        <div className="form-row">
            <label htmlFor={id}>{field.label}{star}</label>
            {help}
            {field.type === 'select' || field.type === 'relation' ? (
                <select id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : field.type === 'relation' ? Number(e.target.value) : e.target.value)} {...aria()}>
                    {field.type === 'relation' ? <option value="">None</option> : null}
                    {(field.type === 'select' ? field.options! : (options[field.source!] ?? [])).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
            ) : field.type === 'textarea' || field.type === 'markdown' ? (
                <textarea id={id} rows={4} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...aria()} />
            ) : (
                <input id={id} type={field.type === 'number' ? 'number' : field.type === 'email' ? 'email' : 'text'} min={field.min} max={field.type === 'number' ? field.max : undefined} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...aria()} />
            )}
            {problem}
        </div>
    );
}
