# Reference library

Each entry marked **Seen** was opened in Chrome on 30 December 2026 at 1440 × 900 (phone entries at
390 × 844) and looked at as a screenshot. That shows layout, type and colour, **not** how it animates:
no animation on these sites was reviewed, so motion notes are about technique, not observed behaviour.

## Galleries asked for
| Gallery | Result |
|---|---|
| Awwwards | Portfolio listing timed out |
| CSS Design Awards | Captcha for automated visitors; not worked around |
| SiteInspire | Rate-limited (429) |
| Godly | Disallows AI crawlers; not scraped |
| Behance, Figma Community | Refused (403) |
| Dribbble | Not verified |

So this library is built from individual sites. A half hour of your own browsing in those galleries
would add what I could not.

The library was gathered for the first comparison. Direction A was then chosen and is built in `portfolio/`;
C remains an exploration.

## 1. Homepage and hero
| Site | Interesting | Adapt | Do not copy |
|---|---|---|---|
| [Dennis Snellenberg](https://dennissnellenberg.com/) · Seen | Cut-out portrait on a flat ground, huge name running past the frame | One person, one big word, no boxes (A) | The marquee name, location pill and globe |
| [Maggie Appleton](https://maggieappleton.com/) · Seen | A sentence as the headline, with a "currently" line | Say what you do in one sentence | Her serif, illustrations and garden metaphor |
| [Locomotive](https://locomotive.ca/en) · Seen | Full-bleed image, small precise type over it | Confidence with few words | Relies on studio photography |
| [Rauno Freiberg](https://rauno.me/) · Seen | Very large type, little else | Restraint | Horizontal scrolling canvas |

## 2. Navigation and page transitions
| Site | Interesting | Adapt | Do not copy |
|---|---|---|---|
| [Brittany Chiang](https://brittanychiang.com/) · Seen | Identity and section list stay fixed while content scrolls | The reading posture of the side rail | Navy and teal theme; it is widely cloned |
| [Lynn Fisher](https://lynnandtonic.com/) · Seen | Navigation as a table of contents with dotted leaders | A side rail that reads like contents | The hand-drawn lettering |

## 3. Project presentation
| Site | Interesting | Adapt | Do not copy |
|---|---|---|---|
| [Locomotive](https://locomotive.ca/en) · Seen | Work listed as very large names between rules | A project index that works with no images (A's `/projects`) | Scale that assumes dozens of projects |
| [Maggie Appleton](https://maggieappleton.com/) · Seen | Cover grid with a short line each | Covers once screenshots exist | Illustrated covers |
| [Payload](https://payloadcms.com/) · Seen | A list of words where one lights and the rest dim | Pillar switching (A) | Product marketing layout |

## 4. About
| Site | Interesting | Adapt | Do not copy |
|---|---|---|---|
| [Maggie Appleton, About](https://maggieappleton.com/about) · Seen | Name, one-line description, then prose with a photo set into it | Story first, photo inside the text | Her wording and palette |
| [Brittany Chiang](https://brittanychiang.com/) · Seen | Plain prose, links inline | Write like a person | A wall of text on a phone |

## 5. Research and publications
| Site | Interesting | Adapt | Do not copy |
|---|---|---|---|
| [Bartosz Ciechanowski](https://ciechanow.ski/) · Seen | Figures you can manipulate, inside the text | An adjustable illustration, once there are results to show | The depth of simulation; months of work each |
| [Distill](https://distill.pub/) · Seen | List with date, tag and a small figure | Publication entries, when you have one | Journal furniture without papers |
| [Gwern](https://gwern.net/) · Seen | Dense, honest, well-indexed writing | State status and unknowns | The density |

## 6. Certifications and achievements
**No strong reference was found.** [Credly](https://info.credly.com/) · Seen, is a company site and shows
nothing about presenting one's own credentials. The layouts here are reasoned from what a reader needs
to verify: title, issuer, date, ID, link, image. Timelines with logos at
[karpathy.ai](https://karpathy.ai/) · Seen, are the closest pattern for recognition.

## 7. Contact
| Site | Interesting | Adapt | Do not copy |
|---|---|---|---|
| [Dennis Snellenberg, Contact](https://dennissnellenberg.com/contact) · Seen | A large invitation; the form reads as numbered questions | Make the form part of the composition | His phone number and company details in view; you publish neither |
| [Josh W. Comeau, Contact](https://www.joshwcomeau.com/contact/) · Seen | Says what to expect before the form | A sentence on what to write about | Air-mail styling and FAQ column |

## 8. Dashboard
| Site | Interesting | Adapt | Do not copy |
|---|---|---|---|
| [Linear](https://linear.app/) · Seen (product shots) | Quiet density, breadcrumbs, grouped sidebar | Restraint and keyboard access | Dark-first; it is an issue tracker |
| [shadcn dashboard example](https://ui.shadcn.com/examples/dashboard) · Seen | Grouped sidebar, table with counts | Sidebar anatomy | Invented charts and metrics |
| [Payload](https://payloadcms.com/) · Seen | Form beside live preview | C's drawer preview | |
| [Tremor](https://tremor.so/) · Seen | Stat presentation | Little | Charts you have no data for |

## 9. Motion
| Source | Use it for |
|---|---|
| [Motion examples](https://motion.dev/examples) · not reviewed | Shared layout and presence patterns |
| [Josh W. Comeau](https://www.joshwcomeau.com/) · Seen (static) | His writing on springs and restraint |
| [Emil Kowalski](https://emilkowal.ski/) · opened, not reviewed | Short durations for interface motion |

Lesson from failures: `basement.studio` and `lusion.co` showed a black screen or loader when captured.
Nothing here hides content behind a loader.

## 10. Responsive
All **Seen** at phone width.
| Site | What happens | Lesson |
|---|---|---|
| Brittany Chiang | Identity, then sections; side list is dropped | A rail needs a different phone form, not a squeeze |
| Dennis Snellenberg | Portrait fills the screen, name runs across it | Let one element be large on a phone |
| Lynn Fisher | Contents list centred, unchanged in idea | A contents list is already a phone menu |
| Maggie Appleton | Headline sentence at large size, menu behind a button | A sentence holds up well at 390 px |
| Linear, Locomotive | Desktop composition scaled and cropped | What to avoid for content that must be read |

## Could not be opened
jhey.dev, cassie.codes, jonbarron.info, lilianweng.github.io, colah.github.io, sanity.io/studio,
directus.io; adhamdannaway.com showed a bot check; the Filament demo only a sign-in.
