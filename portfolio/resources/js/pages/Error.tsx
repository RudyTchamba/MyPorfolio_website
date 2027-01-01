import { Head, Link } from '@inertiajs/react';
import { translator } from '../lib/i18n';

const MESSAGES: Record<number, string> = { 403: 'forbidden', 404: 'notFound', 429: 'tooMany' };

export default function Error({ status, locale }: { status: number; locale: 'en' | 'fr' }) {
    const t = translator(locale);
    return (
        <div className="a">
            <main className="error-page">
                <Head title={String(status)} />
                <h1>{status}</h1>
                <p>{t(MESSAGES[status] ?? 'error')}</p>
                <Link className="btn-primary" href={locale === 'fr' ? '/fr' : '/'}>{t('home')}</Link>
            </main>
        </div>
    );
}

Error.layout = null;
