# Data contracts

What any frontend receives from the backend, and what it may send. A redesign replaces `resources/js` and
`resources/css` and keeps everything here.

The exact TypeScript shapes are in `resources/js/types.ts`; `App\Services\PublicContent` produces them.
Change the two together.

## Rules that hold for every public payload
- Built from **published snapshots** only. A draft, archived or hidden entry is simply absent, and so are
  the links that led to it (`url: null`).
- Already in the page's language. An empty French text falls back to English and sets `untranslated`.
- Rich text arrives as sanitised HTML (`html`, `biography`, `outcomes`, …); every other string is plain text.
- `null` or `""` means "not stated". Do not print a placeholder as if it were a fact.
- Images are `{src, srcset, width, height, alt, caption, focus, cut}`; `focus` is a CSS position and `cut`
  says the background is transparent.
- `illustration` and `figure` are optional hints naming a drawing. A frontend may ignore them.

## Shared by every page (Inertia shared props)
| Prop | Content |
|---|---|
| `site` | name, person, initials, locale, address of the other language, menu (with sub-entries), footer, copyright, social links, email and location (only when shown), portrait, downloadable documents, privacy page address, preview flag |
| `meta` | title, description and sharing image of the page |
| `untranslated` | part of the page is shown in English |
| `flash` | `status` (dashboard), `sent` (contact form) |
| `errors` | field name → message |
| `navMode`, `theme` | the visitor's two display choices, from cookies |
| `analytics` | `enabled`: whether the site may ask for consent; `visitorDays`, `choiceDays`: how long the browser keeps the identifier and the answer |
| `desk` | unread message count, for the signed-in owner only |

## Pages
| Address | Component | Props |
|---|---|---|
| `/` | `Public/Home` | `home: HomeData` (`sections` gives the order of the visible sections) |
| `/about` | `Public/About` | `about: AboutData` |
| `/projects` | `Public/Projects` | heading, `projects: Project[]`, `pillars`, `cta` |
| `/projects/{slug}` | `Public/Project` | `project: ProjectDetail`, `next`, `pillars` |
| `/experience` | `Public/Experience` | `page`: heading, `jobs`, education count and address, `toolbox`, `cta` |
| `/education` | `Public/Education` | `page`: heading, `items`, experience count and address, `cta` |
| `/research` | `Public/Research` | `page`: heading, `entries`, `affiliations`, `outputs`, `cta` |
| `/research/{slug}` | `Public/ResearchItem` | `entry: Research`, `next`, `cta` |
| `/research/at/{slug}` | `Public/Affiliation` | `organisation`, `research`, `outputs`, `cta` |
| `/certifications`, `/certifications/{slug}` | `Public/Certifications`, `Public/Certification` | list or one `Certification` |
| `/achievements` | `Public/Achievements` | heading, `achievements`, `community`, `cta` |
| `/contact` | `Public/Contact` | heading |
| `/{slug}` | `Public/Page` | `page`: title, summary, `blocks` (see `app/Content/Blocks.php`) |

`/fr/…` serves the same pages in French. A hidden page answers 404. A published address that has changed
answers 301 to the new one.

## Contact form
`POST /contact` (or `/fr/contact`), with a CSRF token.

| Field | Rule |
|---|---|
| `name` | required, at most 80 |
| `email` | required, at most 160 |
| `subject` | optional, at most 140 |
| `message` | required, 10 to 4000 |
| `website` | hidden trap, must stay empty |
| `_analytics` | `{session_id, visitor_id}`, only when the visitor agreed to measurement |

Success: `flash.sent`. Too many messages: `errors.form = "rate"`.

## Measurement
`POST /api/v1/events` with `{consent: true, events: [...]}` (at most 20 per request). Each event has
`event_id`, `session_id`, `occurred_at`, `path`, `name` (`page_view`, `visible_time`, `interaction`), and
according to the name `element` (catalogue in `App\Analytics\Events`) or `seconds`. It answers 204 whether or
not anything was kept. Controls are marked in the markup with `data-track="<element>"`; a new frontend keeps
those identifiers. Details: [analytics.md](analytics.md).

The report read by the dashboard, `GET /admin/api/v1/analytics/report?from&to`, is versioned and documented in
the same file.

## Dashboard forms
The dashboard draws its forms from the field declarations the server sends (`app/Content/Resources.php`,
`Copy.php`, `Blocks.php`): name, label, type, whether translated, options and their source. A field declared
there is validated, saved, published and offered for editing without further wiring.
