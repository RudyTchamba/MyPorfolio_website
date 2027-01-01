# Theme system and design tokens

## Behaviour (prototypes and application)
- Three choices: Light, Dark, System. A radio group with a sliding thumb, usable from the keyboard.
- System follows the operating system while the page is open.
- The choice persists, and is applied before the first paint, so there is no flash.
- Where supported, the new theme spreads in a circle from the button; otherwise, and with reduced
  motion, it changes at once.
- Components read colours only from variables, so public pages, forms, dialogs, empty states and the
  dashboard change together.

## In the application
The browser writes a `theme` cookie (left unencrypted, like `nav_mode`), and `app.blade.php` renders
`data-theme` on `<html>`. With "System" no attribute is written and CSS uses
`@media (prefers-color-scheme: dark)`. No inline script, so the security policy is unchanged.

## Tokens (direction A)
### Colour
| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#ECE8DF` | `#0C1311` | Page |
| `--surface` | `#F7F4EE` | `#141E1B` | Raised areas, fields |
| `--ink` | `#10201B` | `#EEEADF` | Text |
| `--ink-2` | `#4D5C55` | `#A3B3AB` | Secondary text |
| `--line` | ink at 17% | ink at 15% | Rules and borders |
| `--accent` | `#AE3E0A` | `#FF8A4C` | Accent text and marks |
| `--accent-fill` | `#E85A1F` | `#FF7A35` | Primary buttons |
| `--on-accent` | `#180A02` | `#180A02` | Text on the fill |
| `--chapter` | `#14463A` | `#123229` | The research band |
| `--gold` | `#A97B1F` | `#E0B155` | Recognition only |
| `--focus` | `#0B63CE` | `#7FB4FF` | Focus ring |

Stage grounds per pillar: software `#DFE6DF` / `#10221D`, data `#F4DED0` / `#2B170B`, research
`#E2DFEE` / `#1B1733`.

Measured contrast (WCAG), light / dark: text 13.8 / 15.6; secondary 5.8 / 8.6; accent 4.9 / 8.1;
button label 5.5 / 7.5. `--gold` is used only on very large figures. Stage grounds, borders and every
other direction are not yet measured.

### Type
| Role | Face | Size | Weight |
|---|---|---|---|
| Display | Bricolage Grotesque | 72–230 px, fluid | 800 |
| Page title | Bricolage Grotesque | 48–124 px | 750 |
| Section | Bricolage Grotesque | 36–68 px | 750 |
| Body | Geist | 17 px (16 on phones) | 400 |
| Label | Geist | 13 px, tracked capitals | 600 |

### Space, shape, motion, layers
| | Values |
|---|---|
| Space | 4, 8, 12, 16, 24, 32, 48, 64, 96, 144 |
| Page gutter / max width | 20–64 px fluid / 1320 px |
| Radius | 2, 8, 16, pill |
| Shadow | Only for things that float: drawer, menu, toast |
| Breakpoints | 360, 768, 1100, 1280, 1500 |
| Durations | 140 ms feedback, 280 ms state, 620 ms page, 720 ms mode switch |
| Easing | out `.22,1,.36,1`; both `.7,0,.12,1` |
| Layers | nav 40, drawer 60, toast 80 |

The dashboard uses the same colours and type with tighter spacing, 14.5 px text and the display face
only for page titles.
