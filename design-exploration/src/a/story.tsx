/* About, second set of photographs: the longer account. As each chapter is read, a spotlight opens
   on its picture; on a phone each picture opens above its own chapter. */
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { person } from '../shared/content';
import { storyChapters as CHAPTERS } from '../shared/story';
import { Words } from '../shared/ui';

export function Story() {
    const [active, setActive] = useState(0);
    const reduced = !!useReducedMotion();
    return (
        <section className="a-story wrap" aria-labelledby="a-story-title">
            <header className="a-head" data-anchor><h2 id="a-story-title"><Words text="Beyond the CV" /></h2><p data-flip="move">{person.motto}</p></header>
            <div className="a-story-grid">
                <ol>{CHAPTERS.map((c, i) => <Chapter key={c.key} chapter={c} index={i} onRead={setActive} reduced={reduced} />)}</ol>
                <div className="a-stagelight" aria-hidden>
                    <div>
                        <AnimatePresence initial={false}>
                            <motion.img
                                key={CHAPTERS[active].key} src={CHAPTERS[active].photo.src} alt="" style={{ objectPosition: CHAPTERS[active].photo.focus }}
                                initial={reduced ? false : { clipPath: 'circle(0% at 50% 34%)', scale: 1.14, zIndex: 2 }}
                                animate={{ clipPath: 'circle(125% at 50% 34%)', scale: 1, zIndex: 2 }}
                                exit={{ opacity: 1, zIndex: 1, transition: { duration: reduced ? 0 : 0.9 } }}
                                transition={reduced ? { duration: 0 } : { duration: 0.9, ease: [0.65, 0, 0.35, 1] }}
                            />
                        </AnimatePresence>
                        <p>{CHAPTERS[active].photo.caption}</p>
                    </div>
                </div>
            </div>
        </section>
    );
}

function Chapter({ chapter, index, onRead, reduced }: { chapter: (typeof CHAPTERS)[number]; index: number; onRead: (i: number) => void; reduced: boolean }) {
    const ref = useRef<HTMLLIElement>(null);
    // The chapter crossing the middle of the screen is the one being read.
    const reading = useInView(ref, { margin: '-48% 0px -48% 0px' });
    useEffect(() => { if (reading) onRead(index); }, [reading, index, onRead]);

    return (
        <li ref={ref} data-anchor data-group>
            <motion.figure initial={reduced ? false : { clipPath: 'circle(0% at 50% 40%)' }} whileInView={{ clipPath: 'circle(125% at 50% 40%)' }} viewport={{ once: true, amount: 0.35 }} transition={{ duration: 1, ease: [0.65, 0, 0.35, 1] }}>
                <img src={chapter.photo.src} alt={chapter.photo.alt} style={{ objectPosition: chapter.photo.focus }} />
                <figcaption>{chapter.photo.caption}</figcaption>
            </motion.figure>
            <h3 data-flip="move">{chapter.title}</h3>
            {chapter.text.map((t) => <p key={t.slice(0, 24)} data-flip="move">{t}</p>)}
            {chapter.draft ? (
                <div className="a-todo" data-flip="move">
                    <strong>Draft, for you to write</strong>
                    <ul>{chapter.draft.map((q) => <li key={q}>{q}</li>)}</ul>
                </div>
            ) : null}
        </li>
    );
}
