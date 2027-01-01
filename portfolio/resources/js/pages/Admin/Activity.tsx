import AdminLayout from '../../layouts/AdminLayout';
import { ActivityList, type Entry } from './Overview';

export default function Activity({ activity }: { activity: Entry[] }) {
    return (
        <AdminLayout title="History">
            <ActivityList activity={activity} />
        </AdminLayout>
    );
}
