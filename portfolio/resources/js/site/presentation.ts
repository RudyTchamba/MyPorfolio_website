import { useInView } from 'motion/react';
import { useEffect, useState, type RefObject } from 'react';
import { useLessMotion } from './motion';

/**
 * A slideshow that behaves: it only runs while on screen and in a visible tab, waits while someone is
 * reading it (pointer or focus inside), stops for good once a slide is chosen by hand, and does not
 * start at all when reduced motion is asked for. The timer itself is a CSS animation on the progress
 * mark, so pausing holds its place.
 */
export function usePresentation(ref: RefObject<HTMLElement | null>, count: number) {
    const reduced = useLessMotion();
    const [index, setIndex] = useState(0);
    const [playing, setPlaying] = useState(true);
    const [held, setHeld] = useState(false);
    const [hidden, setHidden] = useState(false);
    const seen = useInView(ref, { amount: 0.4 });

    useEffect(() => {
        const update = () => setHidden(document.hidden);
        document.addEventListener('visibilitychange', update);
        return () => document.removeEventListener('visibilitychange', update);
    }, []);

    const running = playing && !reduced && count > 1;

    return {
        index: Math.min(index, Math.max(0, count - 1)),
        reduced,
        playing: running,
        running: running && seen && !held && !hidden,
        choose: (i: number) => { setIndex(i); setPlaying(false); },
        /** For `onAnimationEnd`. An animation that steps back to before its start also sends "end", with no time elapsed. */
        next: (event: { elapsedTime: number }) => { if (event.elapsedTime > 0 && count) setIndex((i) => (i + 1) % count); },
        toggle: () => setPlaying((p) => !p),
        hold: {
            onPointerEnter: (e: { pointerType: string }) => e.pointerType === 'mouse' && setHeld(true),
            onPointerLeave: () => setHeld(false),
            onFocus: () => setHeld(true),
            onBlur: () => setHeld(false),
        },
    };
}
