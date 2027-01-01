import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

export type ThemeChoice = 'light' | 'dark' | 'system';
const media = matchMedia('(prefers-color-scheme: dark)');
const resolve = (choice: ThemeChoice) => (choice === 'system' ? (media.matches ? 'dark' : 'light') : choice);

/**
 * Light, dark or system. Where the browser supports view transitions the new theme is revealed in a
 * circle from the control that was pressed; elsewhere, and with reduced motion, it switches at once.
 * Colours are only ever read from CSS variables, so nothing can jump.
 */
export function useTheme() {
    const [choice, setChoice] = useState<ThemeChoice>(() => (localStorage.getItem('dx-theme') as ThemeChoice) || 'system');

    useEffect(() => {
        const follow = () => (document.documentElement.dataset.theme = resolve(choice));
        media.addEventListener('change', follow);
        follow();
        return () => media.removeEventListener('change', follow);
    }, [choice]);

    const choose = (next: ThemeChoice, from?: { clientX: number; clientY: number }) => {
        localStorage.setItem('dx-theme', next);
        const apply = () => {
            flushSync(() => setChoice(next));
            document.documentElement.dataset.theme = resolve(next);
        };
        const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
        if (!doc.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches || resolve(next) === document.documentElement.dataset.theme) {
            apply();
            return;
        }
        const x = from?.clientX ?? innerWidth, y = from?.clientY ?? 0;
        const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        doc.startViewTransition(apply).ready.then(() => {
            document.documentElement.animate(
                { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
                { duration: 520, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' },
            );
        }).catch(() => {});
    };

    return { choice, choose };
}
