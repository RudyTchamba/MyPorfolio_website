/* The figure on A's stage. Each pillar has its own photograph: the next one arrives as a silhouette
   in the stage colour, is lit from the head down, and leaves its shadow behind it. */
import { AnimatePresence, motion } from 'motion/react';
import { photos } from '../shared/photos';
import type { Pillar } from '../shared/content';

export const CAST: Record<Pillar, (typeof photos)['suit']> = { software: photos.suit, data: photos.explaining, research: photos.reasoning };

const EASE = [0.22, 1, 0.36, 1] as const;

export function Cast({ pillar, reduced }: { pillar: Pillar; reduced: boolean }) {
    const who = CAST[pillar];
    const mask = { maskImage: `url(${who.src})`, WebkitMaskImage: `url(${who.src})` };
    return (
        <AnimatePresence initial={!reduced}>
            <motion.div key={pillar} className="a-cast" exit={{ opacity: 0, y: reduced ? 0 : 36, transition: { duration: reduced ? 0 : 0.35 } }}>
                <motion.span
                    className="a-silhouette" style={mask} aria-hidden
                    initial={reduced ? false : { opacity: 0, y: 26, x: 0 }}
                    animate={{ opacity: [0, 1, 1, 0.16], y: 0, x: [0, 0, 0, -22] }}
                    transition={reduced ? { duration: 0 } : { duration: 1.5, times: [0, 0.22, 0.62, 1], ease: 'easeInOut' }}
                />
                <motion.img
                    src={who.src} alt={who.alt}
                    initial={reduced ? false : { clipPath: 'inset(0% 0% 100% 0%)' }}
                    animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
                    transition={reduced ? { duration: 0 } : { duration: 0.8, delay: 0.4, ease: EASE }}
                />
            </motion.div>
        </AnimatePresence>
    );
}
