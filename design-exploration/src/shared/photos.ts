/**
 * Every photograph the two prototypes show, in one place. The files are made from images/ by
 * scripts/photos.py, which strips all metadata. To swap a picture, change it there or here.
 *
 * Captions say only what the picture shows or what the CV states.
 */
export type Photo = {
    src: string;
    alt: string;
    caption: string;
    /** Which part to keep when the frame is narrower than the picture. */
    focus?: string;
    /** Background removed: sits on a colour instead of filling a frame. */
    cut?: boolean;
};

const photo = (name: string, alt: string, caption: string, focus = '50% 30%'): Photo => ({ src: `photos/${name}.webp`, alt, caption, focus, cut: name.startsWith('cut-') });

export const photos = {
    suit: photo('cut-suit', 'Rudy standing in a dark suit, one hand in a pocket', 'At CRI’2025, University of Yaoundé I', '50% 0%'),
    explaining: photo('cut-data', 'Rudy explaining something, both hands raised', 'Presenting, October 2026', '50% 0%'),
    reasoning: photo('cut-research', 'Rudy thinking aloud during a presentation', 'Presenting, October 2026', '50% 0%'),
    smile: photo('cut-smile', 'Rudy smiling while climbing a flight of stairs', 'October 2026', '50% 0%'),
    conference: photo('conference', 'Rudy in a suit next to the CRI’2025 conference banner', 'CRI’2025 conference, December 2025', '68% 50%'),
    speaking: photo('speaking', 'Rudy speaking to an audience with a hand gesture', 'Speaking to a room, October 2026', '55% 30%'),
    gesture: photo('gesture', 'Rudy making a point with both hands', 'Working through an explanation', '45% 30%'),
    laptop: photo('laptop', 'Rudy seated with a laptop, listening', 'Listening, laptop open', '55% 30%'),
    slide: photo('slide', 'Rudy pointing at a projected slide', 'Presenting a slide on credit scoring, October 2026', '80% 50%'),
    treeSmile: photo('tree-smile', 'Rudy seated next to a decorated tree', 'At home, in December', '50% 25%'),
    treeOpen: photo('tree-open', 'Rudy seated next to a decorated tree, arms open', 'At home, in December', '55% 25%'),
    travel: photo('travel', 'Rudy at an airport with a suitcase', 'On the way', '45% 8%'),
    outdoors: photo('outdoors', 'Rudy in a yellow shirt, sitting outside against a wall', 'Outdoors', '50% 30%'),
    shirt: photo('shirt', 'Rudy in a white shirt', 'A quick self-portrait', '50% 35%'),
};

export const allPhotos: Photo[] = Object.values(photos);
