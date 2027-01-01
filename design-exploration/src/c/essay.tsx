/* About: a contact sheet laid on the table. The photographs begin as one pile and spread into their
   places as the page is scrolled. */
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { useRef, type CSSProperties } from 'react';
import { photos } from '../shared/photos';

const SHEET = [photos.conference, photos.speaking, photos.laptop, photos.treeSmile];

export function Essay() {
    const ref = useRef<HTMLDivElement>(null);
    const reduced = useReducedMotion();
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.68', 'start 0.28'] });
    const eased = useSpring(scrollYProgress, { stiffness: 120, damping: 26 });
    const spread = useTransform(eased, [0, 1], [0, 1]);
    return (
        <motion.div ref={ref} className="c-essay c-wrap" style={{ '--p': reduced ? 1 : spread } as unknown as CSSProperties}>
            {SHEET.map((p, i) => (
                <figure key={p.src} data-n={i} data-anchor tabIndex={0}>
                    <img src={p.src} alt={p.alt} style={{ objectPosition: p.focus }} />
                    <figcaption>{p.caption}</figcaption>
                </figure>
            ))}
        </motion.div>
    );
}
