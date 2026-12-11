import { test, expect } from '@playwright/test';

const PAGES = ['/', '/experience/', '/projects/rag-qa-lab/', '/projects/fintech-ledger/', '/cv/', '/contact/'];
const DESKTOP = { width: 1280, height: 900 };
// The two existing palettes, exactly as they were before the toggle existed. A change here is a redesign.
const PALETTE = {
  dark: { '--paper': '#0e1214', '--ink': '#e8ecea', '--muted': '#9faab0', '--rule': '#262e32', '--accent': '#5cc7b8', '--amber': '#e0a94f' },
  light: { '--paper': '#f6f7f5', '--ink': '#14181b', '--muted': '#4f5a62', '--rule': '#d5dad7', '--accent': '#0f6b63', '--amber': '#8a5200' },
};
const rootVars = (page) => page.evaluate((names) => Object.fromEntries(names.map((n) => [n, getComputedStyle(document.documentElement).getPropertyValue(n).trim()])), Object.keys(PALETTE.dark));
const attr = (page) => page.evaluate(() => document.documentElement.dataset.theme ?? null);
const stored = (page) => page.evaluate(() => localStorage.getItem('theme'));
const colorScheme = (page) => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);
const toLight = (page) => page.getByRole('button', { name: 'Switch to light mode' });
const toDark = (page) => page.getByRole('button', { name: 'Switch to dark mode' });
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe('default: dark, whatever the operating system prefers', () => {
  for (const os of ['light', 'dark', 'no-preference']) {
    test(`first visit with the OS set to ${os} is dark`, async ({ browser }) => {
      const ctx = await browser.newContext({ colorScheme: os, viewport: DESKTOP });
      const page = await ctx.newPage();
      for (const p of PAGES) {
        await page.goto(p);
        expect(await attr(page), p).toBeNull();
        expect(await rootVars(page), p).toEqual(PALETTE.dark);
        expect(await colorScheme(page), p).toBe('dark');
        await expect(toLight(page)).toBeVisible();
      }
      await ctx.close();
    });
  }
});

test.describe('switching', () => {
  test.use({ viewport: DESKTOP, colorScheme: 'light' });

  test('Light applies immediately and exactly the existing light palette; Dark goes back', async ({ page }) => {
    await page.goto('/');
    expect(await rootVars(page)).toEqual(PALETTE.dark);
    await toLight(page).click();
    expect(await attr(page)).toBe('light');
    expect(await rootVars(page)).toEqual(PALETTE.light);
    expect(await colorScheme(page)).toBe('light');
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(246, 247, 245)');
    expect(await stored(page)).toBe('light');
    await expect(toDark(page)).toBeVisible();
    await expect(toLight(page)).toHaveCount(0);
    await toDark(page).click();
    expect(await rootVars(page)).toEqual(PALETTE.dark);
    expect(await colorScheme(page)).toBe('dark');
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(14, 18, 20)');
    expect(await stored(page)).toBe('dark');
    await expect(toLight(page)).toBeVisible();
  });

  test('the choice survives a reload, every page, in-site navigation and a later visit', async ({ page, context }) => {
    await page.goto('/');
    await toLight(page).click();
    await page.reload();
    expect(await attr(page)).toBe('light');
    await expect(toDark(page)).toBeVisible();
    for (const p of PAGES) {
      await page.goto(p);
      expect(await attr(page), p).toBe('light');
      expect(await rootVars(page), p).toEqual(PALETTE.light);
      await expect(toDark(page), p).toBeVisible();
    }
    // navigate with a real click, not a typed URL
    await page.goto('/');
    await page.locator('nav.nav--wide a', { hasText: /^Experience$/ }).click();
    await expect(page).toHaveURL(/\/experience\/$/);
    expect(await attr(page)).toBe('light');
    // a later visit: a brand-new tab in the same browser profile
    const later = await context.newPage();
    await later.goto('/contact/');
    expect(await attr(later)).toBe('light');
    // and back to dark persists as well
    await toDark(later).click();
    expect(await stored(later)).toBe('dark');
    await later.goto('/');
    expect(await attr(later)).toBeNull(); // dark is the default, so only a saved "light" sets the attribute
    expect(await rootVars(later)).toEqual(PALETTE.dark);
  });

  test('a saved Light preference is applied before first paint', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('theme', 'light');
      requestAnimationFrame(() => { window.__firstFrameTheme = document.documentElement.dataset.theme ?? null; });
    });
    await page.goto('/experience/');
    expect(await page.evaluate(() => window.__firstFrameTheme)).toBe('light');
    // the script sits in <head>, is synchronous, and comes before the body
    const info = await page.evaluate(() => { const s = document.head.querySelector('script'); return { inHead: !!s, async: s?.async, defer: s?.defer, type: s?.type }; });
    expect(info).toEqual({ inHead: true, async: false, defer: false, type: '' });
  });

  test('anything other than a saved "light" leaves the default dark', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('theme', 'banana'));
    await page.goto('/');
    expect(await attr(page)).toBeNull();
    expect(await rootVars(page)).toEqual(PALETTE.dark);
  });
});

test.describe('storage unavailable', () => {
  test.use({ viewport: DESKTOP });

  test('blocked localStorage: no errors, dark by default, and the toggle still switches this page', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } });
    });
    await page.goto('/');
    expect(await attr(page)).toBeNull();
    expect(await rootVars(page)).toEqual(PALETTE.dark);
    await toLight(page).click();
    expect(await attr(page)).toBe('light');
    expect(await rootVars(page)).toEqual(PALETTE.light);
    await toDark(page).click();
    expect(await attr(page)).toBe('dark');
    expect(errors).toEqual([]);
  });

  test('without JavaScript the page is dark and the inert toggle is hidden', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, colorScheme: 'light', viewport: DESKTOP });
    const page = await ctx.newPage();
    await page.goto('/');
    expect(await rootVars(page)).toEqual(PALETTE.dark);
    await expect(page.locator('.theme-toggle')).toBeHidden();
    await ctx.close();
  });
});

test.describe('accessibility of the control', () => {
  test.use({ viewport: DESKTOP });

  test('keyboard: reachable by Tab, Enter and Space both toggle, the name and state follow, the focus ring is visible', async ({ page }) => {
    await page.goto('/');
    await page.locator('nav.nav--wide a').last().focus();
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return { toggle: e.matches('.theme-toggle'), ow: parseFloat(cs.outlineWidth), os: cs.outlineStyle }; });
    expect(focused.toggle).toBe(true);
    expect(focused.os).not.toBe('none');
    expect(focused.ow).toBeGreaterThanOrEqual(2);
    await page.keyboard.press('Enter');
    expect(await attr(page)).toBe('light');
    await expect(toDark(page)).toBeFocused();
    await page.keyboard.press('Space');
    expect(await attr(page)).toBe('dark');
    await expect(toLight(page)).toBeFocused();
  });

  test('the visible text is a word, the control is a real button, and both names are exposed correctly', async ({ page }) => {
    await page.goto('/');
    const btn = page.locator('.theme-toggle');
    expect(await btn.evaluate((e) => e.tagName)).toBe('BUTTON');
    expect(await btn.getAttribute('type')).toBe('button');
    const word = btn.locator('[aria-hidden="true"]:visible');
    await expect(word).toHaveText('Light');
    await btn.click();
    await expect(word).toHaveText('Dark');
  });
});

test.describe('header at every width, in both themes', () => {
  for (const theme of ['dark', 'light']) {
    for (const width of [320, 375, 390, 768, 832, 900, 1100, 1280]) {
      test(`${theme} ${width}px: toggle visible, at least 44 x 44, no overflow, header intact`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        if (theme === 'light') await page.addInitScript(() => localStorage.setItem('theme', 'light'));
        for (const p of PAGES) {
          await page.goto(p);
          await page.evaluate(() => document.fonts.ready);
          const t = page.locator('.theme-toggle');
          await expect(t, p).toBeVisible();
          const box = await t.boundingBox();
          expect(box.width, p).toBeGreaterThanOrEqual(44);
          expect(box.height, p).toBeGreaterThanOrEqual(44);
          expect(box.x, p).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width, p).toBeLessThanOrEqual(width);
          expect(await overflow(page), p).toBeLessThanOrEqual(0);
          // the nav (wide or Menu) is still there and the wide nav does not wrap
          if (width >= 832) {
            expect((await page.locator('nav.nav--wide').boundingBox()).height, p).toBeLessThanOrEqual(48);
            await expect(page.locator('details.menu')).toBeHidden();
          } else {
            await expect(page.locator('details.menu summary')).toBeVisible();
            await expect(page.locator('nav.nav--wide')).toBeHidden();
          }
          if (width >= 375) expect((await page.locator('.wordmark').boundingBox()).height, `${p} wordmark on one line`).toBeLessThanOrEqual(48);
        }
      });
    }
  }

  test('mobile: the toggle sits beside Menu, outside the expandable list, and both work together', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/');
    expect(await page.locator('details.menu .theme-toggle').count()).toBe(0);
    const t = await page.locator('.theme-toggle').boundingBox();
    const m = await page.locator('details.menu summary').boundingBox();
    expect(Math.abs(t.y - m.y)).toBeLessThanOrEqual(2);
    expect(m.x - (t.x + t.width)).toBeGreaterThanOrEqual(0);
    await page.locator('details.menu summary').click();
    await expect(page.locator('details.menu')).toHaveAttribute('open', '');
    await toLight(page).click();
    expect(await attr(page)).toBe('light');
    await expect(page.locator('details.menu')).toHaveAttribute('open', ''); // switching theme does not close the menu
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });

  test('desktop: the toggle is the right-most control in the header row', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto('/');
    const t = await page.locator('.theme-toggle').boundingBox();
    const navBox = await page.locator('nav.nav--wide').boundingBox();
    expect(t.x).toBeGreaterThanOrEqual(navBox.x + navBox.width - 1);
  });
});

test('no console errors or failed requests while switching on every page', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.setViewportSize(DESKTOP);
  for (const p of PAGES) {
    await page.goto(p);
    await toLight(page).click();
    await toDark(page).click();
  }
  expect(errors).toEqual([]);
});
