# Portfolio

A bilingual (English/French) portfolio with a top bar that physically transforms into a side rail, and a
private dashboard to manage its content.

Laravel 13 · Inertia 3 · React 19 · TypeScript · PostgreSQL. Runs entirely on your machine.

## Requirements
PHP 8.3+ (pdo_pgsql, gd, fileinfo, mbstring), Composer 2, Node 24, and PostgreSQL 15+
(the server programs only need to be installed; no root access or system database is used). PHP's
`exif` extension is used, when present, to turn phone photographs upright.

The media library accepts files up to 10 MB. `php artisan serve` and `composer dev` read
`php/uploads.ini` for this automatically; any other PHP server needs `upload_max_filesize = 10M` and
`post_max_size = 12M` in its own configuration.

## First run
```bash
cd portfolio
nvm use          # Node 24
bin/setup        # installs, creates .env, starts the database, migrates, seeds, asks for your login
composer dev     # http://localhost:8000 — dashboard at /admin
```
`bin/setup` is safe to run again: it keeps your `.env`, database and account.

## Everyday commands
| Command | Does |
|---|---|
| `bin/db start` / `stop` | Your private PostgreSQL in `.pgdata/`, localhost port 5433 |
| `composer dev` | Database, web server and Vite with hot reload. Ctrl+C stops the two servers |
| `php artisan portfolio:admin` | Create the account, or change its email and password (signs out all sessions) |
| `php artisan migrate` | Apply database migrations |
| `php artisan migrate:fresh --seed` | **Erases the database** and reloads the initial content |
| `php artisan retention:prune --dry-run` | Count what has passed its retention period (without `--dry-run`: delete it) |
| `php artisan analytics:erase-visitor` | Delete one visitor's statistics, on request |
| `php artisan portfolio:import-content` | Add the initial content to a database that predates it, without overwriting yours |
| `php artisan db:seed --class=SampleSeeder` | Add obvious placeholder certifications and projects, to see the layouts with several cards. Local use only |
| `npm run check` | Types, lint, PHP style, build, PHP tests, browser tests |

### Database in Docker (optional)
For a machine without a native PostgreSQL. Create `.env` from `.env.example`, set `DB_PASSWORD`, then run
`docker compose up -d --wait` **before** `bin/setup` or `composer dev`: `bin/db` sees the server on the port,
uses it and creates the test databases. `docker compose down` stops it and keeps the data (`down -v` erases it).

Use one or the other. The two keep separate data and share port 5433: run `bin/db stop` first, or choose
another `DB_PORT`.

## Server rendering (optional locally)
```bash
npm run build && php artisan inertia:start-ssr   # in a second terminal, then: php artisan serve
```
Without it pages still work; they are rendered in the browser.

## Where things are
| Path | Contains |
|---|---|
| `resources/js/morph/engine.ts` | The layout transformation |
| `resources/css/site/` | The public design; rules under `html[data-nav]` differ per mode |
| `resources/css/admin.css` | The dashboard design |
| `resources/js/layouts/PublicLayout.tsx` | The one persistent public layout |
| `resources/js/pages/`, `site/`, `components/admin/` | Public pages, their parts, dashboard forms |
| `app/Content/` | Field and block definitions: one source for validation and forms |
| `app/Analytics/` | Audience measurement, off by default |
| `app/Services/` | Publishing, public reading, media, contact |
| `docs/hosting.md` | Hosting comparison; nothing is deployed |
| `database/` | Migrations and seeders |
| `tests/` | `Feature/` (PHPUnit), `e2e/` (Playwright, uses your installed Google Chrome) |

## Documentation
- [Architecture and stack choice](docs/architecture.md)
- [The two navigation modes](docs/navigation-modes.md)
- [Using the dashboard](docs/dashboard.md)
- [Data contracts](docs/data-contracts.md)
- [Audience measurement and legal notes](docs/analytics.md) (French) and the [draft privacy notice](docs/privacy-notice-draft.md)
- [Running, backups, deployment needs](docs/operations.md)
- [Content to verify](docs/content-to-verify.md)

Nothing is deployed.
