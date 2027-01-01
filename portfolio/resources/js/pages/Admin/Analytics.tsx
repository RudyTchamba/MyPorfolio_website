import { Link } from '@inertiajs/react';
import { Info } from 'lucide-react';
import { AudiencePage } from '../../admin/analytics/Audience';
import { InteractionsPage } from '../../admin/analytics/Interactions';
import { OverviewPage } from '../../admin/analytics/Overview';
import { PageViewsPage } from '../../admin/analytics/PageViews';
import { TrafficPage } from '../../admin/analytics/Traffic';
import AdminLayout from '../../layouts/AdminLayout';

const VIEWS = {
    overview: { title: 'Analytics', path: '/admin/analytics', label: 'Overview', Page: OverviewPage },
    traffic: { title: 'Traffic', path: '/admin/analytics/traffic', label: 'Traffic', Page: TrafficPage },
    'page-views': { title: 'Page views', path: '/admin/analytics/page-views', label: 'Page views', Page: PageViewsPage },
    interactions: { title: 'Interactions', path: '/admin/analytics/interactions', label: 'Interactions', Page: InteractionsPage },
    audience: { title: 'Audience', path: '/admin/analytics/audience', label: 'Audience', Page: AudiencePage },
};

type Props = { view: keyof typeof VIEWS; collection: { active: boolean; blockers: string[]; reviewed: string | null } };

export default function Analytics({ view, collection }: Props) {
    const { title, Page } = VIEWS[view];
    return (
        <AdminLayout title={title}>
            <nav className="adm-seg dash-views adm-a" aria-label="Analytics screens">
                {Object.entries(VIEWS).map(([key, v]) => <Link key={key} href={v.path} aria-current={key === view ? 'page' : undefined}>{v.label}</Link>)}
            </nav>
            {collection.active ? null : (
                <div className="dash-note dash-off adm-a" role="note">
                    <Info size={15} aria-hidden />
                    <span><strong>Nothing is being recorded.</strong> {collection.blockers.join(' ')}</span>
                </div>
            )}
            <Page key={view} />
        </AdminLayout>
    );
}
