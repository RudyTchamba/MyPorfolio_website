#!/usr/bin/env bash
# A throwaway copy of the site for the browser tests: its own database and media folder.
set -euo pipefail
cd "$(dirname "$0")/../.."
export DB_DATABASE=portfolio_e2e
export MEDIA_ROOT="$PWD/storage/app/e2e"
export APP_URL=http://127.0.0.1:8100
export CACHE_STORE=array
export APP_DEBUG=false
export VITE_HOT_FILE="$MEDIA_ROOT/no-vite-server"

bin/db start >/dev/null
rm -rf "$MEDIA_ROOT"
php artisan migrate:fresh --seed --force >/dev/null
php artisan db:seed --class=SampleSeeder --force >/dev/null
PORTFOLIO_ADMIN_PASSWORD=e2e-only-password-123 php artisan portfolio:admin --email=owner@example.test >/dev/null

# Stop the whole process group on exit, or the PHP workers outlive the test run.
trap 'trap - TERM INT EXIT; kill 0' TERM INT EXIT
php artisan inertia:start-ssr >/dev/null 2>&1 &
PHP_CLI_SERVER_WORKERS=4 php artisan serve --host=127.0.0.1 --port=8100 --no-reload &
wait
