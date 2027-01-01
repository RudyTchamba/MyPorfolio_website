import { expect, test } from '@playwright/test';
import { holdPlace, mode, placeNow, settled, toggle, watchErrors } from './helpers';

const PAGES = [
    '/', '/about', '/projects', '/projects/sample-project-one', '/experience', '/research',
    '/research/cost-sensitive-credit-scoring', '/research/at/mlns2', '/education', '/certifications', '/certifications/sample-certification-a',
    '/achievements', '/contact', '/fr/projects',
];

test('the same nodes rearrange: nothing is replaced', async ({ page }) => {
    const noErrors = watchErrors(page);
    await page.goto('/');
    const count = await page.evaluate(() => {
        const nodes = document.querySelectorAll('[data-flip]');
        nodes.forEach((node) => ((node as any).__kept = true));
        return nodes.length;
    });
    await toggle(page);
    await settled(page);
    expect(await mode(page)).toBe('vertical');
    const kept = await page.evaluate(() => [...document.querySelectorAll('[data-flip]')].filter((n) => (n as any).__kept).length);
    expect(kept).toBe(count);
    noErrors();
});

test('mid-transition, elements are physically between their old and new places', async ({ page }) => {
    await page.goto('/projects');
    const targets = { navLabel: '.nav > nav li:nth-child(5) a', surface: '.nav-surface', word: '.a-index h2 .w', toggle: '.mode-switch' };
    // Let the page's own entrance finish first.
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
    const read = () =>
        page.evaluate((selectors) =>
            Object.fromEntries(Object.entries(selectors).map(([key, selector]) => {
                const element = document.querySelector(selector as string)!;
                const r = element.getBoundingClientRect();
                return [key, { x: r.x, y: r.y, w: r.width, h: r.height, opacity: getComputedStyle(element).opacity, transform: getComputedStyle(element).transform }];
            })), targets);

    const start = await read();
    await page.evaluate(() => {
        document.querySelector<HTMLElement>('.mode-switch')!.click();
        document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 340; });
    });
    const middle = await read();
    await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
    await settled(page);
    const end = await read();

    const between = (a: number, m: number, b: number) => m > Math.min(a, b) && m < Math.max(a, b);
    expect(between(start.navLabel.x, middle.navLabel.x, end.navLabel.x)).toBe(true);
    expect(between(start.navLabel.y, middle.navLabel.y, end.navLabel.y)).toBe(true);
    expect(between(start.surface.w, middle.surface.w, end.surface.w)).toBe(true);
    expect(between(start.surface.h, middle.surface.h, end.surface.h)).toBe(true);
    expect(between(start.toggle.y, middle.toggle.y, end.toggle.y)).toBe(true);
    expect(between(start.word.x, middle.word.x, end.word.x)).toBe(true);
    for (const [key, value] of Object.entries(middle)) {
        // Controls crossing the page dim on the way, on purpose; surfaces and words never do.
        if (key === 'surface' || key === 'word') expect(value.opacity, key).toBe('1');
        // Translation and size only: no scale, so type and pictures are never stretched.
        expect(value.transform).toBe('none');
    }
});

test('the two modes organise the same content differently', async ({ page }) => {
    await page.goto('/certifications');
    const columns = () => page.locator('.a-gallery').evaluate((g) => getComputedStyle(g).gridTemplateColumns.split(' ').length);
    const names = () => page.locator('.a-gallery :is(h2, h3)').allInnerTexts();
    const before = { columns: await columns(), names: await names() };
    await toggle(page);
    await settled(page);
    expect(before.columns).toBe(3);
    expect(await columns()).toBe(2);
    expect(await names()).toEqual(before.names);
});

for (const path of PAGES) {
    test(`keeps the visitor's place on ${path}`, async ({ page }) => {
        const noErrors = watchErrors(page);
        await page.setViewportSize({ width: 1440, height: 520 });
        await page.goto(path);
        const url = page.url();
        await page.evaluate(() => scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * 0.45, behavior: 'instant' }));

        for (const expected of ['vertical', 'horizontal']) {
            // Reading on a little first, so each switch pins the place the visitor is at now.
            await page.evaluate(() => scrollBy({ top: -24, behavior: 'instant' }));
            const before = await holdPlace(page);
            await toggle(page);
            await settled(page);
            const after = await placeNow(page);
            expect(await mode(page)).toBe(expected);
            expect(page.url()).toBe(url);
            // A page too short to scroll in the new layout cannot hold its place; every other one must.
            if (!after.atEdge) expect(Math.abs(after.y - before), `drift switching to ${expected}`).toBeLessThanOrEqual(3);
            await page.evaluate(() => document.querySelector('[data-test-place]')!.removeAttribute('data-test-place'));
        }
        noErrors();
    });
}

test('filters, form input and focus survive the switch', async ({ page }) => {
    await page.goto('/projects');
    const data = page.locator('.a-filters button').nth(2);
    await data.click();
    await page.getByPlaceholder('Search').fill('sample');
    await toggle(page);
    await settled(page);
    await expect(page.getByPlaceholder('Search')).toHaveValue('sample');
    await expect(data).toHaveAttribute('aria-pressed', 'true');
    expect(page.url()).toContain('kind=data');
    await expect(page.locator('.mode-switch')).toBeFocused();

    await page.goto('/contact');
    await page.locator('#f-name').fill('Half typed');
    await toggle(page);
    await settled(page);
    await expect(page.locator('#f-name')).toHaveValue('Half typed');
});

test('toggling twice in a hurry returns exactly to the start', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 600 });
    await page.goto('/projects/sample-project-one');
    await page.evaluate(() => scrollTo({ top: 900, behavior: 'instant' }));
    const geometry = () => page.evaluate(() => ({ scrollY, foot: document.querySelector('.a-foot')!.getBoundingClientRect().toJSON() }));
    const before = await geometry();
    await toggle(page);
    await page.waitForTimeout(180);
    await toggle(page);
    await settled(page);
    const after = await geometry();
    expect(Math.abs(after.scrollY - before.scrollY)).toBeLessThanOrEqual(3);
    expect(after.foot.width).toBeCloseTo(before.foot.width, 0);
    expect(await mode(page)).toBe('horizontal');
});

test('the choice is remembered, survives navigation and is in the server HTML', async ({ page, request }) => {
    await page.goto('/');
    await toggle(page);
    await settled(page);
    await page.locator('.nav').getByRole('link', { name: 'Research', exact: true }).first().click();
    await expect(page).toHaveURL(/\/research$/);
    expect(await mode(page)).toBe('vertical');
    await page.reload();
    expect(await mode(page)).toBe('vertical');

    const html = await (await request.get('/certifications', { headers: { cookie: 'nav_mode=vertical' } })).text();
    expect(html).toContain('data-nav="vertical"');
    // Server rendered: the content is in the document before any script runs.
    expect(html).toContain('Sample Certification A');
    expect(html).toContain('class="nav"');
});

test('works from the keyboard', async ({ page }) => {
    await page.goto('/');
    await page.locator('.mode-switch').focus();
    await page.keyboard.press('Enter');
    await settled(page);
    expect(await mode(page)).toBe('vertical');
    await expect(page.getByRole('button', { name: /vertical navigation/i })).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Space');
    await settled(page);
    expect(await mode(page)).toBe('horizontal');
});

test('reduced motion rearranges without animating', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/projects');
    await toggle(page);
    expect(await mode(page)).toBe('vertical');
    // The stylesheet shortens its transitions to nothing; none may take visible time.
    expect(await page.evaluate(() => document.getAnimations().filter((a) => Number(a.effect!.getTiming().duration) > 1).length)).toBe(0);
});
