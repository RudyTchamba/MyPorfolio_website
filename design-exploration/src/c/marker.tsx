/* C's signature: a highlighter stroke, drawn by hand when the words it marks come into view. */
import { motion, useReducedMotion } from 'motion/react';

const PATHS = [
    'M6 24 C 62 12, 132 30, 194 19 S 268 11, 294 21',
    'M8 20 C 70 29, 118 10, 182 21 S 262 28, 292 14',
    'M5 26 C 48 16, 146 18, 210 22 S 272 16, 295 12',
];

export function Stroke({ variant = 0, delay = 0.15 }: { variant?: number; delay?: number }) {
    const reduced = useReducedMotion();
    return (
        <svg className="c-stroke" viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden focusable="false">
            <motion.path
                d={PATHS[variant % PATHS.length]}
                initial={reduced ? false : { pathLength: 0, opacity: 0 }}
                whileInView={{ pathLength: 1, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ pathLength: { duration: 0.9, delay, ease: [0.65, 0, 0.35, 1] }, opacity: { duration: 0.1, delay } }}
            />
        </svg>
    );
}
