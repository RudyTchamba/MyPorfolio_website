import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './tests/e2e',
    fullyParallel: false,
    workers: 1,
    reporter: 'list',
    timeout: 45_000,
    use: { baseURL: 'http://127.0.0.1:8100', channel: 'chrome', viewport: { width: 1440, height: 900 }, trace: 'retain-on-failure' },
    webServer: { command: 'tests/e2e/server.sh', url: 'http://127.0.0.1:8100/up', reuseExistingServer: false, timeout: 120_000, gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 } },
});
