/* About, the longer account. C tells it with its marker: one line drawn down the page as it is read,
   a loop round each photograph, and a numbered stop for each chapter. */
import { motion, useInView, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { useRef } from 'react';
import { storyChapters } from '../shared/story';
import { Stroke } from './marker';
import './story.css';

const ROUTE = 'M20 0 C 38 40, 38 60, 20 100 S 2 160, 20 200 S 38 260, 20 300 S 2 360, 20 400 S 38 460, 20 500 S 2 560, 20 600 S 38 660, 20 700 S 2 760, 20 800 S 38 860, 20 900 S 2 960, 20 1000';

const LOOPS = [
    'M214 10 C 334 14, 398 122, 392 258 C 386 408, 302 496, 184 490 C 66 484, 4 378, 10 244 C 16 108, 108 2, 256 24',
    'M150 18 C 280 -8, 396 92, 390 250 C 396 396, 306 488, 196 492 C 74 500, 2 392, 14 258 C 6 130, 78 34, 196 12',
    'M262 20 C 364 62, 404 178, 386 300 C 368 436, 268 502, 152 484 C 44 462, -2 352, 16 222 C 34 94, 150 -4, 292 30',
];

export function Story() {
    const ref = useRef<HTMLDivElement>(null);
    const reduced = !!useReducedMotion();
    // The line reaches as far down as the reader has: its tip stays a little below the middle of the screen.
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.6', 'end 0.6'] });
    const eased = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
    const drawn = useTransform(eased, (v) => `inset(0 -8px ${(1 - Math.min(1, Math.max(0, v))) * 100}% -8px)`);
    return (
        <div ref={ref} className="c-story">
            <div className="c-route" aria-hidden>
                <svg viewBox="0 0 40 1000" preserveAspectRatio="none" focusable="false"><path d={ROUTE} /></svg>
                <motion.svg className="c-route-ink" viewBox="0 0 40 1000" preserveAspectRatio="none" focusable="false" style={reduced ? undefined : { clipPath: drawn }}>
                    <path d={ROUTE} />
                </motion.svg>
            </div>
            <ol>{storyChapters.map((c, i) => <Chapter key={c.key} chapter={c} index={i} reduced={reduced} />)}</ol>
        </div>
    );
}

function Chapter({ chapter, index, reduced }: { chapter: (typeof storyChapters)[number]; index: number; reduced: boolean }) {
    const ref = useRef<HTMLLIElement>(null);
    // Reached once its top has passed the tip of the line, and stays so for everything above.
    const reached = useInView(ref, { margin: '1000% 0px -40% 0px' });
    return (
        <li ref={ref} className="c-chapter" data-reached={reduced || reached} data-anchor data-group>
            <span className="c-stop" aria-hidden>{index + 1}</span>
            <figure data-flip="box">
                <svg className="c-loop" viewBox="0 0 400 500" preserveAspectRatio="none" aria-hidden focusable="false">
                    <motion.path
                        d={LOOPS[index % LOOPS.length]}
                        initial={reduced ? false : { pathLength: 0, opacity: 0 }}
                        whileInView={{ pathLength: 1, opacity: 1 }}
                        viewport={{ once: true, amount: 0.55 }}
                        transition={{ pathLength: { duration: 1.1, delay: 0.15, ease: [0.65, 0, 0.35, 1] }, opacity: { duration: 0.1, delay: 0.15 } }}
                    />
                </svg>
                <img src={chapter.photo.src} alt={chapter.photo.alt} style={{ objectPosition: chapter.photo.focus }} />
                <figcaption>{chapter.photo.caption}</figcaption>
            </figure>
            <div className="c-chapter-text" data-flip="move">
                <h3 className="c-marked">{chapter.title}<Stroke variant={index} delay={0.25} /></h3>
                {chapter.text.map((t) => <p key={t.slice(0, 24)}>{t}</p>)}
                {chapter.draft ? (
                    <div className="c-todo">
                        <strong>Draft, for you to write</strong>
                        <ul>{chapter.draft.map((q) => <li key={q}>{q}</li>)}</ul>
                    </div>
                ) : null}
            </div>
        </li>
    );
}
