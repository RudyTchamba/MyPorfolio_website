import { router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { FieldForm } from '../../components/admin/FieldForm';
import type { Field, Values } from '../../components/admin/types';
import { useUnsaved } from '../../components/admin/useUnsaved';
import AdminLayout from '../../layouts/AdminLayout';
import type { SharedProps } from '../../types';

type Props = { which: string; title: string; fields: Field[]; values: Values };

export default function Singleton(props: Props) {
    return <Editor key={props.which} {...props} />;
}

function Editor({ which, title, fields, values: initial }: Props) {
    const [values, setValues] = useState(initial);
    const [saved, setSaved] = useState(initial);
    const { errors } = usePage<SharedProps>().props;
    const allowLeave = useUnsaved(JSON.stringify(values) !== JSON.stringify(saved));
    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        allowLeave();
        router.put(`/admin/${which}`, { values }, { preserveScroll: true, preserveState: true, onSuccess: () => setSaved(values) });
    };
    return (
        <AdminLayout title={title}>
            <div className="with-panel">
                <aside className="side-panel" aria-label="Saving">
                    <p className="muted">These settings are live as soon as you save them.</p>
                    <button type="submit" form="singleton" className="btn primary wide-only">Save</button>
                    <a className="btn quiet" href="/" target="_blank" rel="noreferrer">View site</a>
                </aside>
                <form id="singleton" className="editor" onSubmit={submit}>
                    <FieldForm fields={fields} values={values} onChange={setValues} errors={errors} options={{}} />
                    <button type="submit" className="btn primary narrow-only">Save</button>
                </form>
            </div>
        </AdminLayout>
    );
}
