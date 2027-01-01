import { router } from '@inertiajs/react';
import AdminLayout from '../../layouts/AdminLayout';

type Message = { id: number; name: string; email: string; subject: string | null; locale?: string; message: string; read_at: string | null; created_at: string };

export default function Messages({ messages, retentionMonths, formOpen }: { messages: Message[]; retentionMonths: number | null; formOpen: boolean }) {
    return (
        <AdminLayout title="Messages">
            {formOpen ? null : <p className="muted">The public form is closed: it accepts nothing until CONTACT_FORM_ENABLED and CONTACT_LEGAL_REVIEW are set.</p>}
            <p className="muted">
                {retentionMonths ? `Messages are deleted ${retentionMonths} months after they arrive.` : 'Messages are kept until you delete them: no retention period is set.'}
            </p>
            {messages.length === 0 ? <p className="muted">No message yet.</p> : null}
            <ul className="sort-list">
                {messages.map((m) => (
                    <li key={m.id} className="sort-row">
                        <article className="sort-content">
                            <h2 className="record-name">{m.subject || `Message from ${m.name}`} {m.read_at ? null : <span className="badge changed">new</span>}</h2>
                            <p className="muted">{m.name} · <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject ?? 'your message'}`)}`}>{m.email}</a> · {new Date(m.created_at).toLocaleString()}</p>
                            <p className="message-body">{m.message}</p>
                            <div className="actions">
                                <button type="button" className="btn" onClick={() => router.post(`/admin/messages/${m.id}/read`, {}, { preserveScroll: true })}>{m.read_at ? 'Mark unread' : 'Mark read'}</button>
                                <button type="button" className="btn destructive" onClick={() => confirm('Delete this message?') && router.delete(`/admin/messages/${m.id}`, { preserveScroll: true })}>Delete</button>
                            </div>
                        </article>
                    </li>
                ))}
            </ul>
        </AdminLayout>
    );
}
