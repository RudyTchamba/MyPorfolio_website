import { useSyncExternalStore } from 'react';

const subscribe = (listener: () => void) => {
    addEventListener('hashchange', listener);
    return () => removeEventListener('hashchange', listener);
};

/** "#/d1/projects/fmsb" → ["d1", "projects", "fmsb"] */
export function useRoute() {
    const hash = useSyncExternalStore(subscribe, () => location.hash);
    return hash.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean);
}
