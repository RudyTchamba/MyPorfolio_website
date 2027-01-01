/* The dashboard home: what visitors did (when that is measured), and, separately, the state of the
   content. The editorial figures come from the records themselves. */
import { Link, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { AnalyticsSummary } from '../../admin/analytics/Summary';
import AdminLayout from '../../layouts/AdminLayout';

type Collection = { key: string; title: string; published: number; drafts: number; archived: number; changed: number };
type Pending = { resource: string; id: number; label: string; kind: string; changed: boolean };
type Check = { label: string; href: string };
export type Entry = { id: number; action: string; subject: string; label: string; created_at: string };

type Props = { collections: Collection[]; pending: Pending[]; checks: Check[]; unread: number; activity: Entry[] };

export function ActivityList({ activity }: { activity: Entry[] }) {
    if (!activity.length) return <p className="adm-muted">Nothing yet. Publish or edit something and it will be listed here.</p>;
    return (
        <ul className="adm-activity">
            {activity.map((a) => (
                <li key={a.id}>
                    <span>{a.action}{a.subject === 'Session' ? '' : ` ${a.subject.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()}`}: <strong>{a.label}</strong></span>
                    <time dateTime={a.created_at}>{new Date(a.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Douala' })}</time>
                </li>
            ))}
        </ul>
    );
}

export default function Overview({ collections, pending, checks, unread, activity }: Props) {
    const counted = collections.filter((c) => c.published + c.drafts + c.archived > 0);
    const most = Math.max(1, ...counted.map((c) => c.published + c.drafts));
    const live = collections.reduce((sum, c) => sum + c.published, 0);
    const drafts = collections.reduce((sum, c) => sum + c.drafts, 0);
    const publish = (p: Pending) => router.post(`/admin/content/${p.resource}/${p.id}/publish`, {}, { preserveScroll: true });

    return (
        <AdminLayout title="Overview">
            <div className="adm-head">
                <div>
                    <h1>Overview</h1>
                    <p>{pending.length ? `${pending.length} ${pending.length === 1 ? 'entry is' : 'entries are'} waiting to be published.` : 'Everything is published.'}</p>
                </div>
                <div className="adm-actions">
                    <Link className="adm-btn adm-btn-main" href="/admin/content/projects/new"><Plus size={16} aria-hidden />New project</Link>
                    <Link className="adm-btn" href="/admin/copy">Edit homepage</Link>
                </div>
            </div>

            <AnalyticsSummary />

            <section className="dash-content" aria-labelledby="dash-content-title">
                <header className="dash-divider">
                    <h2 id="dash-content-title">Your content</h2>
                    <p>Counted from what is in the CMS. These are not visitor statistics.</p>
                </header>
                <div className="dash-grid">
                    <section className="dash-panel dash-span-7" aria-label="Publication status">
                        <header>
                            <div><h2>Publication status</h2><p>{live} published · {drafts} {drafts === 1 ? 'draft' : 'drafts'}</p></div>
                            <p className="dash-legend"><span><i data-kind="live" />Published</span><span><i data-kind="draft" />Draft</span></p>
                        </header>
                        <ul className="dash-status">
                            {counted.map((c) => (
                                <li key={c.key}>
                                    <Link href={`/admin/content/${c.key}`}>{c.title}</Link>
                                    <span className="dash-stack" aria-hidden><i data-kind="live" style={{ width: `${(c.published / most) * 100}%` }} /><i data-kind="draft" style={{ width: `${(c.drafts / most) * 100}%` }} /></span>
                                    <span className="dash-status-count"><strong>{c.published}</strong> published{c.drafts ? <> · <strong>{c.drafts}</strong> draft</> : null}{c.archived ? <> · <strong>{c.archived}</strong> archived</> : null}</span>
                                </li>
                            ))}
                        </ul>
                    </section>
                    <section className="dash-panel dash-span-5" aria-label="Recent activity">
                        <header><div><h2>Recent activity</h2><p><Link className="adm-link" href="/admin/activity">Full history</Link></p></div></header>
                        <ActivityList activity={activity} />
                        <h3 className="dash-sub">Quick actions</h3>
                        <ul className="adm-quick">
                            {[['research', 'research'], ['certifications', 'certification'], ['publications', 'scientific output'], ['achievements', 'achievement']].map(([key, name]) => (
                                <li key={key}><Link href={`/admin/content/${key}/new`}><Plus size={15} aria-hidden />New {name}</Link></li>
                            ))}
                        </ul>
                    </section>
                    <section className="dash-panel dash-span-12" aria-label="Needs your attention">
                        <header><div><h2>Needs your attention</h2><p>Messages, drafts to publish and gaps to fill</p></div></header>
                        {unread || pending.length || checks.length ? (
                            <ul className="adm-queue">
                                {unread ? (
                                    <li><div><strong>{unread} unread {unread === 1 ? 'message' : 'messages'}</strong><span>From the contact form</span></div><Link className="adm-btn" href="/admin/messages">Read</Link></li>
                                ) : null}
                                {checks.map((check) => (
                                    <li key={check.label}><div><strong>{check.label}</strong></div><Link className="adm-btn" href={check.href}>Fix</Link></li>
                                ))}
                                {pending.map((p) => (
                                    <li key={`${p.resource}-${p.id}`}>
                                        <div><Link href={`/admin/content/${p.resource}/${p.id}`}>{p.label}</Link><span>{p.changed ? 'Unpublished edits' : 'Draft'} · {p.kind}</span></div>
                                        <button type="button" className="adm-btn" onClick={() => publish(p)} aria-label={`Publish ${p.label}`}>Publish</button>
                                    </li>
                                ))}
                            </ul>
                        ) : <p className="adm-muted">Nothing is waiting.</p>}
                    </section>
                </div>
            </section>
        </AdminLayout>
    );
}
