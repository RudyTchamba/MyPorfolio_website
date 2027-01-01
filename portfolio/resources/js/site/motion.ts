import { useReducedMotion } from 'motion/react';
import { useSyncExternalStore } from 'react';

const never = () => () => {};

/**
 * The visitor's wish for less motion, false until the page has hydrated: the server cannot know it, and
 * markup that differed would not hydrate.
 */
export function useLessMotion() {
    const hydrated = useSyncExternalStore(never, () => true, () => false);
    const reduced = useReducedMotion();
    return hydrated && !!reduced;
}
