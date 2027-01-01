import { expect, type Page } from '@playwright/test';

export const toggle = (page: Page) => page.locator('.mode-switch').click();
export const settled = (page: Page) => page.waitForFunction(() => !('morphing' in document.documentElement.dataset));
export const mode = (page: Page) => page.evaluate(() => document.documentElement.dataset.nav);

/** Fails the test on any script or console error. */
export function watchErrors(page: Page) {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    return () => expect(errors).toEqual([]);
}

/** Marks the block at the reading line and returns where that point of it sits on screen. */
export function holdPlace(page: Page) {
    return page.evaluate(() => {
        const nav = document.querySelector('.nav')!.getBoundingClientRect();
        const line = (nav.top <= 0 && nav.height < innerHeight / 2 ? nav.bottom : 0) + innerHeight * 0.2;
        const blocks = [...document.querySelectorAll('[data-anchor]')]
            .map((element) => ({ element, rect: element.getBoundingClientRect() }))
            .filter((b) => b.rect.height)
            .map((b) => ({ ...b, distance: b.rect.top > line ? b.rect.top - line : b.rect.bottom < line ? line - b.rect.bottom : 0 }))
            .sort((a, b) => a.distance - b.distance || a.rect.height - b.rect.height);
        const { element, rect } = blocks[0];
        const fraction = Math.min(1, Math.max(0, (line - rect.top) / rect.height));
        element.setAttribute('data-test-place', String(fraction));
        return rect.top + fraction * rect.height;
    });
}

export function placeNow(page: Page) {
    return page.evaluate(() => {
        const element = document.querySelector('[data-test-place]')!;
        const rect = element.getBoundingClientRect();
        const max = document.documentElement.scrollHeight - innerHeight;
        return { y: rect.top + Number(element.getAttribute('data-test-place')) * rect.height, atEdge: scrollY <= 1 || scrollY >= max - 1 };
    });
}
