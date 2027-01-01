import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { mode, settled, toggle, watchErrors } from './helpers';

const PAGES = ['/', '/about', '/projects', '/projects/sample-project-one', '/experience', '/education', '/research', '/research/cost-sensitive-credit-scoring', '/research/at/mlns2', '/certifications', '/certifications/sample-certification-a', '/achievements', '/contact', '/fr'];

for (const [name, width, height] of [['desktop', 1440, 900], ['laptop', 1024, 768], ['tablet', 820, 1180], ['phone', 390, 844], ['small phone', 320, 640]] as const) {
    test(`no sideways overflow in either mode on a ${name}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        for (const vertical of [false, true]) {
            await page.context().addCookies([{ name: 'nav_mode', value: vertical ? 'vertical' : 'horizontal', url: 'http://127.0.0.1:8100' }]);
            for (const path of PAGES) {
                await page.goto(path);
                const overflow = await page.evaluate(() => {
                    const limit = document.documentElement.clientWidth + 1;
                    return [...document.querySelectorAll('main *, footer *')]
                        .filter((e) => {
                            if (e.getBoundingClientRect().right <= limit) return false;
                            // Anything inside a box that clips or scrolls on purpose never widens the page.
                            for (let box = e.parentElement; box && box !== document.body; box = box.parentElement) {
                                if (getComputedStyle(box).overflowX !== 'visible') return false;
                            }
                            return true;
                        })
                        .map((e) => `${e.tagName}.${e.className}`).slice(0, 3);
                });
                expect(overflow, `${path} ${vertical ? 'vertical' : 'horizontal'}`).toEqual([]);
                expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
            }
        }
    });
}

test('on a phone the vertical mode is a dock that opens and closes', async ({ page }) => {
    const noErrors = watchErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('.dock-toggle')).toBeHidden();
    await toggle(page);
    await settled(page);
    expect(await mode(page)).toBe('vertical');
    const about = page.locator('.nav').getByRole('link', { name: 'About', exact: true });
    await expect(about).toBeHidden();
    await page.locator('.dock-toggle').click();
    await expect(about).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(about).toBeHidden();
    const dock = await page.locator('.nav').boundingBox();
    expect(dock!.y + dock!.height).toBeCloseTo(844, 0);
    await page.locator('.dock-toggle').click();
    await about.click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(about).toBeHidden();
    noErrors();
});

test('accessibility checks pass in both modes', async ({ page }) => {
    test.setTimeout(120_000);
    // Text that fades in as it is read is checked in its readable state.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const vertical of [false, true]) {
        await page.context().addCookies([{ name: 'nav_mode', value: vertical ? 'vertical' : 'horizontal', url: 'http://127.0.0.1:8100' }]);
        for (const path of PAGES) {
            await page.goto(path);
            const { violations } = await new AxeBuilder({ page }).analyze();
            expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`), `${path} ${vertical ? 'vertical' : 'horizontal'}`).toEqual([]);
        }
    }
});

test('switching language keeps the page', async ({ page }) => {
    await page.goto('/certifications');
    await page.locator('.lang').click();
    await expect(page).toHaveURL(/\/fr\/certifications$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page.locator('.nav').getByRole('link', { name: 'Accueil' })).toBeVisible();
    await page.locator('.lang').click();
    await expect(page).toHaveURL(/127\.0\.0\.1:8100\/certifications$/);
});

test('switching language keeps live filters', async ({ page }) => {
    await page.goto('/projects');
    await page.locator('.a-filters button').nth(2).click();
    await page.locator('.lang').click();
    await expect(page).toHaveURL(/\/fr\/projects\?kind=data$/);
    await expect(page.locator('.a-filters button').nth(2)).toHaveAttribute('aria-pressed', 'true');
});
