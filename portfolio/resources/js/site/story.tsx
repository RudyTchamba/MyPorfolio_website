/* About, second set of photographs: the longer account. As each chapter is read, a spotlight opens on
   its picture; on a phone each picture opens above its own chapter. */
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { StoryChapter } from '../types';
import { Prose } from './link';
import { Words } from './ui';

export function Story({ title, motto, chapters }: { title: string; motto: string; chapters: StoryChapter[] }) {
    const [active, setActive] = useState(0);
    const reduced = !!useReducedMotion();
    const read = useCallback((i: number) => setActive(i), []);
    const lit = chapters[active]?.photo ?? chapters.find((c) => c.photo)?.photo;
    return (
        <section className="a-story wrap" aria-labelledby="a-story-title">
            <header className="a-head" data-anchor><h2 id="a-story-title"><Words text={title} /></h2>{motto ? <p data-flip="move">{motto}</p> : null}</header>
            <div className="a-story-grid">
                <ol>{chapters.map((c, i) => <Chapter key={c.id} chapter={c} index={i} onRead={read} reduced={reduced} />)}</ol>
                {lit ? (
                    <div className="a-stagelight" aria-hidden>
                        <div>
                            <AnimatePresence initial={false}>
                                <motion.img
                                    key={lit.src} src={lit.src} alt="" style={{ objectPosition: lit.focus }}
                                    initial={reduced ? false : { clipPath: 'circle(0% at 50% 34%)', scale: 1.14, zIndex: 2 }}
                                    animate={{ clipPath: 'circle(125% at 50% 34%)', scale: 1, zIndex: 2 }}
                                    exit={{ opacity: 1, zIndex: 1, transition: { duration: reduced ? 0 : 0.9 } }}
                                    transition={reduced ? { duration: 0 } : { duration: 0.9, ease: [0.65, 0, 0.35, 1] }}
                                />
                            </AnimatePresence>
                            {lit.caption ? <p>{lit.caption}</p> : null}
                        </div>
                    </div>
                ) : null}
            </div>
        </section>
    );
}

function Chapter({ chapter, index, onRead, reduced }: { chapter: StoryChapter; index: number; onRead: (i: number) => void; reduced: boolean }) {
    const ref = useRef<HTMLLIElement>(null);
    // The chapter crossing the middle of the screen is the one being read.
    const reading = useInView(ref, { margin: '-48% 0px -48% 0px' });
    useEffect(() => { if (reading) onRead(index); }, [reading, index, onRead]);
    const photo = chapter.photo;

    return (
        <li ref={ref} data-anchor data-group>
            {photo ? (
                <motion.figure initial={reduced ? false : { clipPath: 'circle(0% at 50% 40%)' }} whileInView={{ clipPath: 'circle(125% at 50% 40%)' }} viewport={{ once: true, amount: 0.35 }} transition={{ duration: 1, ease: [0.65, 0, 0.35, 1] }}>
                    <img src={photo.src} srcSet={photo.srcset} sizes="100vw" alt={photo.alt} loading="lazy" style={{ objectPosition: photo.focus }} />
                    {photo.caption ? <figcaption>{photo.caption}</figcaption> : null}
                </motion.figure>
            ) : null}
            <h3 data-flip="move">{chapter.title}</h3>
            <Prose html={chapter.html} />
        </li>
    );
}
