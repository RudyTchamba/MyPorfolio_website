# Libraries and design tools

Versions and licences checked 30 December 2026.

## Animation
| Option | Licence | Verdict |
|---|---|---|
| **Motion 15** (`motion`) | MIT | **Use** for page changes, scroll-linked effects, shared elements, presence and lists. Load through `LazyMotion` to keep the first load small |
| **Existing FLIP engine** (Web Animations API) | yours | **Keep** for the mode switch. Motion's layout animations scale elements, which stretches type and corner radii across a whole page |
| View Transitions API | browser | **Use** for the theme reveal only; degrades to an instant change |
| GSAP 3.15 | free "no charge" licence, not open source | Not needed. Flip and SplitText are good, but they would duplicate Motion and the engine |
| Lenis (smooth scroll) | MIT | No. Changes how scrolling feels and complicates keeping the reading position |

## Components and icons
| Option | Licence | Verdict |
|---|---|---|
| **Native `<dialog>` and popover** | browser | **Use** for drawer, confirm, palette and toasts: focus handling for free |
| Radix UI / Base UI | MIT | Add only for a control that is hard to make accessible, such as a combobox |
| shadcn/ui | MIT, copied in | Not adopted: brings Tailwind and a recognisable look |
| React Bits | MIT + Commons Clause | Ideas only; a paid tier exists |
| Aceternity UI | own licence | Ideas only; pricing not verified |
| Magic UI | MIT | Ideas only |
| **Lucide** | ISC | **Keep**, already in use |
| Phosphor, Iconoir | MIT | No reason to mix icon sets |

No component library was copied into the prototypes.

## Fonts
All open-licence, self-hosted through Fontsource: Bricolage Grotesque and Geist (A, and the application),
Schibsted Grotesk (C).

## Weight of the prototype
One JavaScript bundle of about 180 kB compressed, holding A, C and the dashboard (build of 1 January 2027).
This is not a measure of the application, which is built and split separately.
