/*
 * The public side of audience measurement. Mount <VisitorAnalytics /> once in the public layout; it renders
 * nothing and does nothing while collection is off. <ConsentSettings /> lets a visitor change their answer.
 */
import { Link, usePage } from '@inertiajs/react';
import { useEffect, useSyncExternalStore } from 'react';
import { choice, configure, privacySignal, setChoice, subscribe, type Flags } from './tracker';
import './consent.css';

export { consentPayload, track } from './tracker';

const TEXT = {
    en: {
        label: 'Audience measurement',
        body: 'May this site count your visit? It stores a random identifier in your browser to measure which pages are read. No advertising, no tracking on other sites.',
        accept: 'Accept', refuse: 'Refuse', more: 'Privacy notice', change: 'Audience measurement choice',
    },
    fr: {
        label: 'Mesure d’audience',
        body: 'Ce site peut-il compter votre visite ? Il conserve dans votre navigateur un identifiant aléatoire pour savoir quelles pages sont lues. Aucune publicité, aucun suivi sur d’autres sites.',
        accept: 'Accepter', refuse: 'Refuser', more: 'Politique de confidentialité', change: 'Choix sur la mesure d’audience',
    },
};

function useAnalytics() {
    const props = usePage().props as unknown as { analytics?: Flags; site?: { locale?: string } | null };
    const flags: Flags = props.analytics ?? { enabled: false };
    const answer = useSyncExternalStore(subscribe, choice, () => null);
    return { flags, answer, text: TEXT[props.site?.locale === 'fr' ? 'fr' : 'en'] };
}

export default function VisitorAnalytics({ noticeUrl }: { noticeUrl?: string }) {
    const { flags, answer, text } = useAnalytics();

    const { enabled, visitorDays, choiceDays } = flags;
    useEffect(() => configure({ enabled, visitorDays, choiceDays }), [enabled, visitorDays, choiceDays]);

    if (!flags.enabled || answer !== null || privacySignal()) return null;

    return (
        <section className="consent-banner" aria-label={text.label}>
            <p>
                {text.body}
                {noticeUrl ? <> <Link href={noticeUrl}>{text.more}</Link></> : null}
            </p>
            <div className="consent-actions">
                <button type="button" onClick={() => setChoice('refused')}>{text.refuse}</button>
                <button type="button" onClick={() => setChoice('granted')}>{text.accept}</button>
            </div>
        </section>
    );
}

/** For the footer: brings the question back. */
export function ConsentSettings() {
    const { flags, answer, text } = useAnalytics();
    if (!flags.enabled || answer === null || privacySignal()) return null;

    return <button type="button" className="consent-settings" onClick={() => setChoice(null)}>{text.change}</button>;
}
