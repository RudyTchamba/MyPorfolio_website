/**
 * The layout transformation. Both navigation modes are the same DOM nodes; only the CSS keyed on
 * <html data-nav> differs. Changing modes therefore is: measure, switch the attribute, keep the
 * visitor's place, then animate every tracked element from where it was to where it now is.
 *
 *   data-flip="move"  text and controls: translated only, so type is never stretched
 *   data-flip="box"   absolutely positioned surfaces, image frames and bars: position and size
 *   data-flip="fold"  the navigation surface: like "box", but one side shrinks before the other grows
 *   data-flip-children  each direct child is a "move" element (used for rendered Markdown)
 *   data-anchor       a block the scroll position can be pinned to
 *   data-group        parts of one card share a delay, so a card travels as one thing
 *
 * Tracked elements never contain one another, so there are no nested transforms to undo.
 */

const DURATION = 720;
const EASING = 'cubic-bezier(.7,0,.12,1)';
const STAGGER = 16;
const MAX_DELAY = 140;

type Box = { left: number; top: number; width: number; height: number };
type Anchor = { element: Element; fraction: number; line: number };

let animations: Animation[] = [];
let generation = 0;
/** The last anchor used, with the view it was taken in. */
let held: { anchor: Anchor; scrollY: number; width: number; height: number; top: number } | null = null;

const tracked = () => Array.from(document.querySelectorAll<HTMLElement>('[data-flip], [data-flip-children] > *'));

function measure(element: HTMLElement): Box | null {
    if (element.checkVisibility && !element.checkVisibility({ visibilityProperty: true })) return null;
    const { left, top, width, height } = element.getBoundingClientRect();
    return width || height ? { left, top, width, height } : null;
}

/** Only animate what can be seen at the start or at the end. */
const onScreen = (box: Box) => box.top < innerHeight * 1.5 && box.top + box.height > -innerHeight * 0.5;

function pickAnchor(): Anchor | null {
    if (scrollY < 8) return null;
    // Reused so that switching back and forth returns exactly; dropped after a scroll, a resize or a
    // change of content above it.
    if (
        held &&
        Math.abs(held.scrollY - scrollY) < 2 &&
        held.width === innerWidth &&
        held.height === innerHeight &&
        held.anchor.element.isConnected &&
        Math.abs(held.anchor.element.getBoundingClientRect().top - held.top) < 2
    ) {
        return held.anchor;
    }

    const nav = document.querySelector('.site-nav')?.getBoundingClientRect();
    const navBottom = nav && nav.top <= 0 && nav.height < innerHeight / 2 ? nav.bottom : 0;
    const line = navBottom + innerHeight * 0.2;

    let best: { element: Element; rect: DOMRect; distance: number } | null = null;
    for (const element of document.querySelectorAll('[data-anchor]')) {
        const rect = element.getBoundingClientRect();
        if (!rect.height) continue;
        const distance = rect.top > line ? rect.top - line : rect.bottom < line ? line - rect.bottom : 0;
        // The closest block wins; among blocks that contain the line, the smallest one.
        if (!best || distance < best.distance || (distance === best.distance && rect.height < best.rect.height)) {
            best = { element, rect, distance };
        }
    }
    if (!best) return null;
    const fraction = Math.min(1, Math.max(0, (line - best.rect.top) / best.rect.height));

    return { element: best.element, fraction, line: best.rect.top + fraction * best.rect.height };
}

function restore(anchor: Anchor) {
    const rect = anchor.element.getBoundingClientRect();
    window.scrollBy({ top: rect.top + anchor.fraction * rect.height - anchor.line, behavior: 'instant' });
    held = { anchor, scrollY, width: innerWidth, height: innerHeight, top: anchor.element.getBoundingClientRect().top };
}

export function finishMorph() {
    generation++;
    animations.forEach((animation) => animation.cancel());
    animations = [];
    delete document.documentElement.dataset.morphing;
}

/** Runs `apply` (which switches the mode) and animates the difference. */
export function morph(apply: () => void) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Measured before cancelling, so a second click starts from where things are mid-flight.
    const before = new Map<HTMLElement, Box | null>(tracked().map((element) => [element, measure(element)]));
    finishMorph();
    // Picked once nothing is in flight, so it is judged where it really sits.
    const anchor = pickAnchor();

    document.documentElement.dataset.morphing = '';
    apply();
    if (anchor) restore(anchor);

    if (reduced) {
        finishMorph();
        return;
    }

    const run = generation;
    // Groups set off in the order they sit on screen, so the change sweeps from the top left.
    const order = [...document.querySelectorAll('[data-group]')]
        .map((group) => ({ group, rect: group.getBoundingClientRect() }))
        .filter((g) => g.rect.bottom > 0 && g.rect.top < innerHeight)
        .sort((a, b) => a.rect.top + a.rect.left * 0.5 - (b.rect.top + b.rect.left * 0.5));
    const groups = new Map(order.map((g, i) => [g.group, Math.min(i * STAGGER, MAX_DELAY)]));
    const delayFor = (element: HTMLElement) => {
        const group = element.closest('[data-group]');
        return group ? (groups.get(group) ?? 0) : 0;
    };

    // Read every final position first, then start the animations, to avoid repeated layout.
    const after = tracked().map((element) => ({ element, to: measure(element), from: before.get(element) ?? null }));

    for (const { element, to, from } of after) {
        if (!to || !(onScreen(to) || (from && onScreen(from)))) continue;
        const fold = element.dataset.flip === 'fold';
        const box = element.dataset.flip === 'box';
        // Links and controls in the navigation cross the page on their way to the other edge.
        const inNav = !fold && !box && !!element.closest('.nav') && !element.classList.contains('nav-brand');
        const delay = inNav ? 0 : delayFor(element);
        const timing: KeyframeAnimationOptions = { duration: DURATION, delay, easing: EASING, fill: 'backwards' };

        if (!from) {
            animations.push(element.animate([{ opacity: 0 }, { opacity: 1 }], { ...timing, duration: DURATION / 2, delay: delay + DURATION / 2 }));
            continue;
        }
        const dx = from.left - to.left;
        const dy = Math.max(-innerHeight * 1.2, Math.min(innerHeight * 1.2, from.top - to.top));
        if (inNav && Math.hypot(dx, dy) > 80) {
            animations.push(element.animate([{ opacity: 1 }, { opacity: 0.08, offset: 0.22 }, { opacity: 0.08, offset: 0.68 }, { opacity: 1 }], { duration: DURATION, fill: 'backwards' }));
        }
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && (!(box || fold) || (Math.abs(from.width - to.width) < 0.5 && Math.abs(from.height - to.height) < 0.5))) continue;

        if (fold) {
            // Changing both sides at once would sweep a large dark slab across the page. In two beats
            // the bar draws in and then drops into a rail, and the reverse on the way back.
            const early = { ...timing, duration: DURATION * 0.62 };
            const late = { ...early, delay: DURATION * 0.38 };
            const widthFirst = to.width < from.width;
            animations.push(
                element.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }], timing),
                element.animate([{ width: `${from.width}px` }, { width: `${to.width}px` }], widthFirst ? early : late),
                element.animate([{ height: `${from.height}px` }, { height: `${to.height}px` }], widthFirst ? late : early),
            );
            continue;
        }

        animations.push(
            element.animate(
                box
                    ? [
                          { translate: `${dx}px ${dy}px`, width: `${from.width}px`, height: `${from.height}px` },
                          { translate: '0px 0px', width: `${to.width}px`, height: `${to.height}px` },
                      ]
                    : [{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }],
                timing,
            ),
        );
    }

    Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
        if (run === generation) finishMorph();
    });
}
