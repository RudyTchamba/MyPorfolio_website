# The two navigation modes

## How the transformation works
Both modes are **the same DOM nodes**. React never renders something different per mode: a single
attribute, `<html data-nav="horizontal|vertical">`, switches the CSS rules under `html[data-nav=…]` in `resources/css/site/`.

On a switch (`resources/js/morph/engine.ts`):
1. Measure every tracked element, including any still in flight.
2. Remember which block sits at the reading line.
3. Change the attribute; the browser lays the page out in the new mode.
4. Scroll so that block is back at the same spot on screen.
5. Animate each element from its old rectangle to its new one (720 ms). The navigation surface folds in
   two beats (one side shrinks before the other grows), so it never sweeps across the page as a slab.

URL, filters, form input and focus are untouched because nothing is re-created. The choice is saved
in a `nav_mode` cookie, so the server renders the right mode first time.

## Rules for new components
- Text, buttons, metadata: `data-flip="move"` (translated only, never scaled).
- Surfaces, image frames, bars: an absolutely positioned `data-flip="box"` layer inside a normal-flow slot
  (position and size animate; images are re-cropped, not stretched).
- Rendered Markdown: `data-flip-children` on the container.
- `data-flip="fold"` is for the navigation surface only.
- Blocks the reader can be "at": `data-anchor`. Parts of one card: `data-group` on the card.
- **Never nest one tracked element in another**, and no CSS transitions or transforms on them.
- Anything that depends on the browser (reduced motion, the address bar) is read after hydration, so that the
  server and the first client render agree (`resources/js/site/motion.ts`).

With "reduce motion" set in the system, the layout changes instantly and keeps your place.

## Limits
- On a page too short to scroll in the new layout, the position cannot be held exactly.
- A paragraph's line breaks change at once, before it moves.
- If you switch from a phone's dock, the list opens so the items are seen arriving.
