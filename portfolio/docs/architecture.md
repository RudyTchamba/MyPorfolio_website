# Architecture

Laravel 13 · Inertia 3 · React 19 · TypeScript · PostgreSQL 16. One application, no separate API except for
analytics.

## 1. The rule: the backend outlives the frontend

| Layer | Where | May know about | Must not know about |
|---|---|---|---|
| Presentation | `resources/js`, `resources/css` | the data contracts | tables, publication rules |
| HTTP | `app/Http` | services, requests, policies | visual components |
| Content rules | `app/Content` | field and resource declarations, validation | React |
| Business operations | `app/Services`, `app/Analytics` | models | Inertia, components |
| Data access | `app/Models`, `database` | PostgreSQL | pages |

- Controllers are thin. Public pages receive plain arrays built by `App\Services\PublicContent`; their shape
  is documented in [data-contracts.md](data-contracts.md). A new frontend consumes the same arrays.
- No model, table or column is named after a visual component of the current design. Two presentation hints
  exist (`illustration`, `figure`): optional keys a frontend may ignore.
- Every rule (who may publish what, what is public, what is counted) is enforced on the server.
- Not used, on purpose: microservices, a REST API per screen, repositories wrapping Eloquent.

## 2. Content

### Lifecycle
Publishable records have a **working copy** (columns) and a **published snapshot** (`published`, jsonb).
`status` is `draft`, `published` or `archived`. Public pages read snapshots only; authenticated preview is
the one exception. A draft may be incomplete; what publishing requires is declared per resource
(`publish_requires` and `App\Services\Publisher`).

Relations are real (foreign keys and pivot tables) and are also listed in the snapshot, so that an unpublished
change of relation is not visible publicly.

### Entities
| Area | Entities | Relations |
|---|---|---|
| Identity | `profiles`, `settings` (one row each), `social_links` | profile → photo |
| Site structure | `navigation_items`, `pages`, `page_templates`, `slug_redirects` | navigation item → parent, page |
| Home | `pillars`, `settings.copy`, `settings.home_sections` | pillar → photo, project, skill category |
| Work | `projects`, `project_categories` | ↔ skills, → cover media |
| Path | `experiences`, `educations` (separate modules) | experience ↔ skills, → project, research; education → research |
| Research | `research_items`, `organisations`, `people`, `publications` (scientific outputs of every type) | research ↔ organisations, people (with role), skills; output → research, organisation; organisation → parent, ↔ partners |
| Participation | `involvements` (talks, committees, attendance) | → organisation. Never counted as research |
| Recognition | `certifications`, `achievements` | certification ↔ skills |
| About | `story_chapters`, `settings.about_gallery` | chapter → photo |
| Skills | `skills`, `skill_categories` | logo: bundled key or uploaded image |
| Files | `media`, `documents` | a document is a media file with a public name, visibility and status |
| Page texts | `settings.copy`, `settings.sections`, `settings.home_sections` | headings, buttons, visibility |
| Messages, history | `contact_messages`, `activity_logs` | |
| Measurement | `analytics_events`, `analytics_daily`, `analytics_state` | |

### Contact details and files
Nothing is public because it exists. The email has its own switch, so have the location and every link; no
telephone or street address field exists. A file is served publicly only while published content uses it; a
CV is public only through a **published and visible** document. Images are re-encoded on upload, which removes
metadata. Accepted: JPEG, PNG, WebP, PDF.

## 3. Interfaces
- **Public and dashboard pages**: Inertia responses carrying the documented arrays.
- **Analytics ingestion**: `POST /api/v1/events` (JSON, versioned).
- **Analytics report**: `GET /admin/api/v1/analytics/report?from&to` (authenticated, JSON, versioned).

## 4. Analytics
Specification: [analytics.md](analytics.md). Events are stored in UTC and cut into days and hours in
`Africa/Douala`. **Public collection is off by default** and needs two settings
(`ANALYTICS_COLLECTION=true` and `ANALYTICS_LEGAL_REVIEW=<date>`) plus the visitor's consent. No raw IP
address is stored; `null` means unknown and is never shown as zero.

Retention periods have one source, `config/retention.php`. `App\Services\Retention` applies them
(`retention:prune`, daily); `App\Analytics\Erasure` removes one visitor's events on request.

## 5. Security
One administrator (a unique column makes a second account impossible); no registration or web password reset.
Session authentication, CSRF, idle and absolute session expiry, rate-limited sign-in (per address; per /64 in
IPv6). Every `/admin` route except sign-in sits in one `auth` group, checked by a test that walks all routes.
Content Security Policy with per-request nonces. Stored content is data, never markup: Markdown is rendered
with HTML and unsafe links removed, link schemes are allow-listed, each media field accepts only its kind of
file. Sessions store no IP address or user agent; rate limits use a keyed hash of the address. A hidden page
takes its entries and files off the site. The analytics ingestion route is the only CSRF exemption and checks
origin, size, rate and that the page exists.

## 6. Dependencies of the frontend
`motion` (the approved animations), `lucide-react` (icons), `@dnd-kit` (keyboard-accessible reordering), two
open-licence fonts. Tool logos are bundled files with their sources in `public/tools/SOURCES.md`.

Running, backups and what a deployment would need: [operations.md](operations.md).
