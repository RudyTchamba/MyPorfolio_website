# Photographs and motion

Photographs and motion of A and C. A is now integrated in `portfolio/`, which keeps its own copies of the
prepared photographs (`database/seeders/assets/photos/`). C remains an exploration.

## Where each photograph is

| File in `public/photos/` | Original in `images/` | A | C |
|---|---|---|---|
| `cut-suit` | CRI'2025 set, `…01-49-17` | Hero, Software Engineering | |
| `cut-data` | `…150749484` | Hero, Data Science & AI | |
| `cut-research` | `…150750376` | Hero, Research | |
| `cut-smile` | `…153112661` | Home portrait circle, About curtains | Portrait on every page; dashboard avatar in both |
| `conference` | CRI'2025 set, `…01-49-17` | About curtains | About sheet; home hero with the side rail |
| `speaking` | `…150859169` | About curtains | About sheet |
| `laptop` | `…143312780` | About curtains | About sheet; home invitation |
| `slide` | `…151151735` | Credit scoring research page | Credit scoring research page |
| `gesture` | `…150923545` | "What I am trying to find out" | "What I am trying to find out"; Research page; home hero with the side rail |
| `travel` | `…01-48-51` | "How I got here" | "How I got here" |
| `outdoors` | `…01-48-44` | "How I approach work" | "How I approach work" |
| `shirt` | `…22_09-58-43` | "Beyond my own screen" | "Beyond my own screen"; Contact |
| `tree-open` | `DSC_1114` | "Off the clock" | "Off the clock" |
| `tree-smile` | `DSC_1115` | | About sheet |

Left out: the dim suit-and-tie selfies, the mirror selfies, and wide shots where someone else is as
prominent as you. The four HEIC files were not examined.

**What was done to them** (`scripts/photos.py`, which can be run again): rotated as the camera recorded,
cropped, resized and saved without metadata. The cut-outs only remove the background, along a
hand-traced outline. The projected slide is blurred, because it shows results that are not published.
Nothing on you is retouched.

The words of "Beyond the CV" are in `src/shared/story.ts`: edit them once for both directions.

To swap one, change its line in `scripts/photos.py` (the file and crop) or `src/shared/photos.ts`
(caption, alternative text, focal point).

## Motion

Each direction has one idea, used three ways. Different between A and C on purpose.

**A, the stage.** Light and curtains, because A is organised around a person on a stage.
- *Hero.* Choosing a pillar brings in that pillar's photograph: first its silhouette in the stage colour,
  then the light from the head down, leaving a shadow behind. It introduces the three in turn, six seconds
  each, until you choose one. A button pauses it.
- *About, first set.* Four curtains; one open, the others a slice. Side by side under the top bar, stacked
  beside the side rail.
- *About, second set.* A longer account in five chapters. A spotlight opens on the photograph of the
  chapter being read; on a phone each opens above its chapter.

**C, the marker.** C's lime highlighter, now drawn by hand.
- Strokes draw under headings; the portrait stands out of a lime circle that moves once, then only under
  the pointer.
- *About, first set.* A pile of prints that spreads into an editorial layout as the page is scrolled.
- *About, second set.* "Beyond the CV": one marker line drawn down the page as it is read, a loop round
  each photograph and a numbered stop for each of the five chapters. On a narrow screen the line runs down
  the left.
- The index underlines the row under the pointer, and a focused pillar stretches its dots into strokes.

**Restraint.** Automatic motion runs only on screen in a visible tab, waits while the pointer or keyboard
focus is inside, and stops once something is chosen by hand. With "reduce motion" set nothing moves by
itself: both slideshows stay still and lose their pause buttons, and C's prints start laid out.

## What changed in C besides photographs
The framed table became an open index with pill column headings; card grids became flowing lists and
uneven shapes; white sections pass into grey over a wave; Tools reads as lines of names; Community is a
dotted line. Every entry, filter, row, tab and link is still there.

## To confirm or write
The open questions about content are kept in one place:
[`portfolio/docs/content-to-verify.md`](../../portfolio/docs/content-to-verify.md).

## Before anything is published
- `images/` is ignored by Git because at least 22 of the originals record a GPS position. Never
  commit that folder. Only the stripped copies in `public/photos/` are meant to travel.
- Some originals show other people. The crops used here are of you; in `slide` part of a seated person is
  visible. Ask them, or crop further, if in doubt.
- `cut-suit` comes from a 768 × 1020 copy and looks soft on a large sharp screen. The camera original
  would fix that.
