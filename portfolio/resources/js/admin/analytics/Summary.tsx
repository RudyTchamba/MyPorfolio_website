/* The analytics block of the dashboard home: the same figures as the analytics overview. */
import { Link } from '@inertiajs/react';
import { Visits } from './Overview';
import { AnalyticsFrame } from './parts';

export function AnalyticsSummary() {
    return (
        <section className="dash-summary" aria-labelledby="dash-summary-title">
            <header className="dash-summary-head">
                <h2 id="dash-summary-title">Website analytics</h2>
                <Link href="/admin/analytics" className="adm-link">All analytics</Link>
            </header>
            <AnalyticsFrame title="Summary" sub="">
                {(report, compare) => <Visits report={report} compare={compare} />}
            </AnalyticsFrame>
        </section>
    );
}
