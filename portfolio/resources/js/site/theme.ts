import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import type { ThemeChoice } from '../types';

const media = () => matchMedia('(prefers-color-scheme: dark)');
const resolve = (choice: ThemeChoice) => (choice === 'system' ? (media().matches ? 'dark' : 'light') : choice);

/**
 * Light, dark or system. The choice is a cookie, so the server renders the right one; public/theme.js
 * settles "system" before the first paint. Where the browser supports view transitions the new theme is
 * revealed in a circle from the control that was pressed. This module also runs during server rendering,
 * so it touches the browser only inside effects and handlers.
 */
export function useTheme(initial: ThemeChoice) {
    const [choice, setChoice] = useState<ThemeChoice>(initial);

    useEffect(() => {
        // The other switch (site or dashboard) may have changed it since the page was served.
        const stored = document.documentElement.dataset.themeChoice as ThemeChoice | undefined;
        if (stored && stored !== choice) setChoice(stored);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        const follow = () => {
            document.documentElement.dataset.theme = resolve((document.documentElement.dataset.themeChoice as ThemeChoice) || choice);
        };
        const query = media();
        query.addEventListener('change', follow);
        return () => query.removeEventListener('change', follow);
    }, [choice]);

    const choose = (next: ThemeChoice, from?: { clientX: number; clientY: number }) => {
        document.cookie = `theme=${next}; path=/; max-age=31536000; samesite=lax`;
        const root = document.documentElement;
        const changes = resolve(next) !== root.dataset.theme;
        const apply = () => {
            flushSync(() => setChoice(next));
            root.dataset.themeChoice = next;
            root.dataset.theme = resolve(next);
        };
        const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
        if (!doc.startViewTransition || !changes || matchMedia('(prefers-reduced-motion: reduce)').matches) {
            apply();
            return;
        }
        const x = from?.clientX ?? innerWidth;
        const y = from?.clientY ?? 0;
        const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        doc.startViewTransition(apply).ready.then(() => {
            root.animate(
                { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
                { duration: 520, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' },
            );
        }).catch(() => {});
    };

    return { choice, choose };
}
