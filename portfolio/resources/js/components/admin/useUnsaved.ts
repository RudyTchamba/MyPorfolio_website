import { router } from '@inertiajs/react';
import { useEffect, useRef } from 'react';

/** Warns before losing edits. Returns a function to call just before a deliberate save or delete. */
export function useUnsaved(dirty: boolean) {
    const allow = useRef(false);
    useEffect(() => {
        const unload = (e: BeforeUnloadEvent) => dirty && !allow.current && e.preventDefault();
        addEventListener('beforeunload', unload);
        const stop = router.on('before', (event) => {
            const visit = event.detail.visit;
            if (visit.method !== 'get' || !dirty || allow.current) return true;
            return confirm('You have unsaved changes. Leave this page?');
        });
        return () => {
            removeEventListener('beforeunload', unload);
            stop();
        };
    }, [dirty]);

    return () => {
        allow.current = true;
        setTimeout(() => (allow.current = false), 3000);
    };
}
