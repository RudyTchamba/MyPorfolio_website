import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

async function signIn(page: Page) {
    await page.goto('/admin/login');
    await page.getByLabel('Email').fill('owner@example.test');
    await page.getByLabel('Password').fill('e2e-only-password-123');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
}

// A 1x1 is enough to exercise the upload pipeline.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

test('the dashboard is closed to visitors', async ({ page }) => {
    for (const path of ['/admin', '/admin/content/certifications', '/admin/preview/certifications/1', '/admin/media.json']) {
        await page.goto(path);
        await expect(page).toHaveURL(/\/admin\/login$/);
    }
});

test('a certification goes from creation to publication and back', async ({ page, browser }) => {
    const noErrors = watchErrors(page);
    const visitor = await (await browser.newContext()).newPage();
    await signIn(page);
    await page.goto('/admin/content/certifications/new');
    await page.getByLabel('Official name *').fill('Browser Test Credential');
    await page.getByLabel('Address slug').fill('browser-test-credential');
    await page.getByLabel('Issuing organisation').fill('Test Authority');
    await page.getByLabel('Date of completion or issue').fill('2026-06');
    await page.getByLabel('Description (English)', { exact: true }).fill('Written by the browser test.');
    await page.getByLabel('Description (French)', { exact: true }).fill('Écrit par le test.');
    await page.getByLabel('Upload certificate image or badge').setInputFiles({ name: 'badge.png', mimeType: 'image/png', buffer: PNG });
    await expect(page.getByRole('link', { name: 'badge.png' })).toBeVisible();
    await page.getByRole('button', { name: 'Save draft' }).first().click();
    await expect(page.getByText('Created as a draft.')).toBeVisible();
    await expect(page.getByText('not saved')).toBeHidden();

    // Publishing without confirming completion is refused.
    await page.getByRole('button', { name: 'Publish', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('Confirm that you completed');
    expect((await visitor.goto('/certifications/browser-test-credential'))!.status()).toBe(404);

    const [preview] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: 'Preview (English)' }).click()]);
    await expect(preview.getByRole('heading', { name: 'Browser Test Credential' })).toBeVisible();
    await expect(preview.getByText('Preview — this is not the published page')).toBeVisible();
    await preview.close();

    await page.getByLabel('I have completed this and obtained it').check();
    await page.getByRole('button', { name: 'Publish', exact: true }).click();
    await expect(page.getByText('Published.')).toBeVisible();
    await visitor.goto('/certifications');
    await expect(visitor.getByRole('heading', { name: 'Browser Test Credential' })).toBeVisible();
    await visitor.goto('/fr/certifications/browser-test-credential');
    await expect(visitor.getByText('Écrit par le test.')).toBeVisible();

    await page.getByRole('button', { name: 'Unpublish' }).click();
    await expect(page.getByText('Unpublished.')).toBeVisible();
    expect((await visitor.goto('/certifications/browser-test-credential'))!.status()).toBe(404);

    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Delete certification' }).click();
    await expect(page.getByText('Deleted.')).toBeVisible();
    noErrors();
});

test('a page is built from blocks, previewed and published', async ({ page, browser }) => {
    const visitor = await (await browser.newContext()).newPage();
    await signIn(page);
    await page.goto('/admin/pages');
    await page.getByLabel('Title').fill('Speaking');
    await expect(page.getByLabel('Address slug')).toHaveValue('speaking');
    await page.getByRole('button', { name: 'Create draft page' }).click();
    await expect(page.getByRole('heading', { name: 'Speaking', level: 1 })).toBeVisible();

    await page.getByLabel('Add a block').selectOption('richText');
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await page.getByLabel('Heading (English)').fill('Upcoming talks');
    await page.getByLabel('Text (English)').fill('A **draft** paragraph.');
    await page.getByRole('button', { name: 'Save and preview' }).click();
    await expect(page.frameLocator('iframe[title="Page preview"]').getByRole('heading', { name: 'Upcoming talks' })).toBeVisible();
    expect((await visitor.goto('/speaking'))!.status()).toBe(404);

    await page.getByRole('button', { name: 'Publish', exact: true }).click();
    await expect(page.getByText('Published.')).toBeVisible();
    await expect(page.getByText('not saved')).toBeHidden();
    await visitor.goto('/speaking');
    await expect(visitor.getByRole('heading', { name: 'Upcoming talks' })).toBeVisible();
    await expect(visitor.locator('.prose strong')).toHaveText('draft');
});

test('dashboard screens are accessible and fit a phone', async ({ page }) => {
    test.setTimeout(90_000);
    await signIn(page);
    const paths = ['/admin', '/admin/content/certifications', '/admin/content/projects/1', '/admin/pages', '/admin/media', '/admin/settings', '/admin/profile'];
    for (const path of paths) {
        await page.goto(path);
        await expect(page.locator('h1')).toBeVisible();
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`), path).toEqual([]);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of paths) {
        await page.goto(path);
        await expect(page.locator('h1')).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
    }
});

test('the five audience screens say plainly that nothing is measured, and search finds records', async ({ page }) => {
    const noErrors = watchErrors(page);
    await signIn(page);
    for (const path of ['', '/traffic', '/page-views', '/interactions', '/audience']) {
        await page.goto(`/admin/analytics${path}`);
        await expect(page.getByText('Nothing is being recorded.')).toBeVisible();
        await expect(page.getByText('No event recorded yet')).toBeVisible();
    }
    await page.getByRole('button', { name: '7 days' }).click();
    await expect(page.getByRole('button', { name: '7 days' })).toHaveAttribute('aria-pressed', 'true');

    await page.keyboard.press('Control+k');
    const search = page.getByRole('dialog', { name: 'Search' });
    await search.getByRole('textbox').fill('alerte');
    // Records arrive a moment after the dialog opens.
    await expect(search.getByRole('button', { name: /ALERTE/ }).first()).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/admin\/content\/projects\/\d+$/);

    await page.goto('/admin/content/projects');
    await page.getByRole('searchbox').fill('sample project two');
    await expect(page.locator('.sort-row')).toHaveCount(1);
    noErrors();
});
