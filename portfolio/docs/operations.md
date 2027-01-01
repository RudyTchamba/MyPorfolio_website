# Running and maintaining

Local installation and everyday commands are in the [README](../README.md).

## Database
- `php artisan migrate` applies new migrations. Migrations of this project only add; they do not drop data.
- **Never run `migrate:fresh` or `db:wipe` on a database you care about.** Tests use their own databases
  (`portfolio_test`, `portfolio_e2e`).
- Back up both the database and the uploaded files; one is useless without the other:

```bash
pg_dump -h 127.0.0.1 -p 5433 -Fc portfolio > ~/portfolio.dump     # asks for DB_PASSWORD
tar -czf ~/portfolio-media.tar.gz storage/app/private
```
Restore with `pg_restore --clean --if-exists -d portfolio ~/portfolio.dump` and unpack the archive in the
project folder. Keep the backups private: they contain contact messages.

## Scheduled tasks
One cron line runs them all: `* * * * * cd /path/to/portfolio && php artisan schedule:run`

| Task | When (Africa/Douala) | Does |
|---|---|---|
| `analytics:aggregate` | 00:15 | daily totals |
| `retention:prune` | 00:45 | deletes statistics and contact messages past their retention |
| `cache:prune-expired` | daily | removes expired rate-limit entries |

Without it nothing is pruned. To run the scheduler on your own machine: `php artisan schedule:work`.

## Retention and erasure
Periods are set in `config/retention.php` only, through `.env`. Contact messages have no default: none is
deleted until `CONTACT_RETENTION_MONTHS` is set. Before setting or shortening a period, count what would go:

```bash
php artisan retention:prune --dry-run   # counts, deletes nothing
php artisan retention:prune             # deletes what has expired; safe to repeat
php artisan analytics:erase-visitor     # one visitor's statistics, on request (asks for the identifier)
```

## Opening the contact form
On your own machine and in tests the form is always open. Anywhere else the server refuses messages and the
contact page says the form is not open yet, until **both** are set:

```
CONTACT_FORM_ENABLED=true
CONTACT_LEGAL_REVIEW=2027-01-31   # the date of the review, not in the future
```
Before setting them: the legal review ([analytics.md](analytics.md) §8), a retention period
(`CONTACT_RETENTION_MONTHS`) and a published privacy notice. There is no e-mail notification: messages are
read in the dashboard.

## Before putting it online (not done, not covered by this project yet)
| Need | Detail |
|---|---|
| Services | PHP 8.3+ with `pdo_pgsql`, `gd`, `fileinfo`, `mbstring`, `exif` (declared in `composer.json`); PostgreSQL 15+; a Node 24 process for server rendering (`php artisan inertia:start-ssr`); HTTPS; cron |
| Build | `composer install --no-dev`, `npm ci && npm run build`, `php artisan migrate --force` |
| Environment | `APP_ENV=production`, `APP_DEBUG=false`, a new `APP_KEY`, `APP_URL`, `SESSION_SECURE_COOKIE=true`, database credentials, `TRUSTED_PROXIES` if behind a proxy |
| Storage | `MEDIA_ROOT` (default `storage/app/private`) on a disk that survives deployments and is not served directly |
| Uploads | `upload_max_filesize = 10M`, `post_max_size = 12M` |
| Legal | Law n° 2024/017 requires prior authorisation for processing personal data, which includes the contact form, and for transfers abroad: see [analytics.md](analytics.md) §8 before choosing a host |
| Measurement | stays off until `ANALYTICS_COLLECTION=true` and `ANALYTICS_LEGAL_REVIEW=<date>` |
| Contact form | stays closed until `CONTACT_FORM_ENABLED=true` and `CONTACT_LEGAL_REVIEW=<date>` |
| Host | not chosen: see the [comparison](hosting.md) |
