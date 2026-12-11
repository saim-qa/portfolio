import { test, expect } from '@playwright/test';
import { site } from '../src/data/site.mjs';

const DESKTOP = { width: 1280, height: 900 };
const WIDTHS = [320, 375, 390, 768, 1280];
const PAGES = ['/', '/experience/', '/projects/rag-qa-lab/', '/projects/fintech-ledger/', '/cv/', '/contact/'];
// The nav item for each page; /cv/ has none, because the CV item links straight to the PDF.
const NAV_FOR = { '/experience/': 'Experience', '/projects/rag-qa-lab/': 'RAG QA Lab', '/projects/fintech-ledger/': 'FinTech Ledger', '/contact/': 'Contact' };

const metrics = (loc) => loc.evaluate((a) => {
  const r = a.getBoundingClientRect(); const cs = getComputedStyle(a);
  return { w: r.width, h: r.height, weight: Number(cs.fontWeight), bw: parseFloat(cs.borderBottomWidth), bs: cs.borderBottomStyle, blw: parseFloat(cs.borderLeftWidth), bc: cs.borderBottomColor, blc: cs.borderLeftColor };
});

test.describe('desktop navigation', () => {
  test.use({ viewport: DESKTOP });

  test('every item is a link with a target of at least 44 x 44px, including the narrow "CV" item', async ({ page }) => {
    await page.goto('/');
    const links = page.locator('nav.nav--wide a');
    await expect(links).toHaveCount(site.routes.length);
    for (const a of await links.all()) {
      const m = await metrics(a);
      expect(m.w, await a.innerText()).toBeGreaterThanOrEqual(44);
      expect(m.h, await a.innerText()).toBeGreaterThanOrEqual(44);
    }
    await expect(links.filter({ hasText: /^CV$/ })).toHaveAttribute('href', '/cv.pdf');
  });

  for (const [path, label] of Object.entries(NAV_FOR)) {
    test(`${path}: the current page is visibly marked (weight and a solid underline), and only that item`, async ({ page }) => {
      await page.goto(path);
      const current = page.locator('nav.nav--wide a[aria-current="page"]');
      await expect(current).toHaveCount(1);
      await expect(current).toHaveText(label);
      const cur = await metrics(current);
      expect(cur.weight).toBeGreaterThanOrEqual(700);
      expect(cur.bw).toBeGreaterThanOrEqual(2);
      expect(cur.bs).toBe('solid');
      expect(cur.bc).not.toBe('rgba(0, 0, 0, 0)');
      // every other item is lighter and has no visible bar, so the difference does not rely on colour
      for (const other of await page.locator('nav.nav--wide a:not([aria-current])').all()) {
        const m = await metrics(other);
        expect(m.weight).toBeLessThan(700);
        expect(m.bc).toBe('rgba(0, 0, 0, 0)');
      }
    });
  }

  test('Home and /cv/ have no current item: Home is the wordmark, and the CV item is the PDF', async ({ page }) => {
    for (const p of ['/', '/cv/']) {
      await page.goto(p);
      await expect(page.locator('nav a[aria-current]')).toHaveCount(0);
    }
  });

  test('keyboard: Tab reaches each navigation link in order and the focus ring is visible', async ({ page }) => {
    await page.goto('/experience/');
    await page.keyboard.press('Tab'); // skip link
    await page.keyboard.press('Tab'); // wordmark
    const seen = [];
    for (let i = 0; i < site.routes.length; i++) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return { text: e.textContent.trim(), ow: parseFloat(cs.outlineWidth), os: cs.outlineStyle, inNav: !!e.closest('nav.nav--wide') }; });
      expect(info.inNav).toBe(true);
      expect(info.os).not.toBe('none');
      expect(info.ow).toBeGreaterThanOrEqual(2);
      seen.push(info.text);
    }
    expect(seen).toEqual(site.routes.map((r) => r.label));
  });

  test('every navigation destination works: pages load with one h1, and the CV item opens the unchanged PDF', async ({ page, request }) => {
    for (const r of site.routes) {
      await page.goto('/');
      const href = r.navHref ?? r.href;
      const link = page.locator('nav.nav--wide a', { hasText: new RegExp(`^${r.label}$`) });
      await expect(link).toHaveAttribute('href', href);
      if (href.endsWith('.pdf')) {
        const res = await request.get(href);
        expect(res.status()).toBe(200);
        expect(res.headers()['content-type']).toMatch(/application\/pdf/);
        const { createHash } = await import('node:crypto');
        expect(createHash('sha256').update(await res.body()).digest('hex')).toBe('9d61a19e457fb5ccb06961e4b35f6c5fae770bd2ec4bc52303eb65738b65f729');
      } else {
        await link.click();
        await expect(page).toHaveURL(new RegExp(href.replace(/\//g, '\\/') + '$'));
        await expect(page.locator('h1')).toHaveCount(1);
      }
    }
  });
});

test.describe('mobile menu', () => {
  for (const width of [320, 375, 390]) {
    test.describe(`${width}px`, () => {
      test.use({ viewport: { width, height: 800 } });

      test('links are full width with targets of at least 44px, and the menu does not overflow the page', async ({ page }) => {
        await page.goto('/experience/');
        await page.locator('details.menu summary').click();
        const links = page.locator('details.menu a');
        await expect(links).toHaveCount(site.routes.length);
        for (const a of await links.all()) {
          const box = await a.boundingBox();
          expect(box.width, await a.innerText()).toBeGreaterThanOrEqual(width - 1);
          expect(box.height, await a.innerText()).toBeGreaterThanOrEqual(44);
          expect(box.x).toBeGreaterThanOrEqual(0);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      });

      test('the current page is marked in the menu by weight and a bar, not by colour alone', async ({ page }) => {
        await page.goto('/projects/rag-qa-lab/');
        await page.locator('details.menu summary').click();
        const current = page.locator('details.menu a[aria-current="page"]');
        await expect(current).toHaveCount(1);
        await expect(current).toHaveText('RAG QA Lab');
        const cur = await metrics(current);
        expect(cur.weight).toBeGreaterThanOrEqual(700);
        expect(cur.blw).toBeGreaterThanOrEqual(3);
        expect(cur.blc).not.toBe('rgba(0, 0, 0, 0)');
        const other = await metrics(page.locator('details.menu a:not([aria-current])').first());
        expect(other.weight).toBeLessThan(700);
        expect(other.blc).toBe('rgba(0, 0, 0, 0)');
      });
    });
  }

  test.describe('behaviour', () => {
    test.use({ viewport: { width: 390, height: 800 } });

    test('keyboard: the summary opens the menu, Tab walks the links, and the CV item is the PDF', async ({ page }) => {
      await page.goto('/contact/');
      const menu = page.locator('details.menu');
      await menu.locator('summary').focus();
      await page.keyboard.press('Enter');
      await expect(menu).toHaveAttribute('open', '');
      const texts = [];
      for (let i = 0; i < site.routes.length; i++) {
        await page.keyboard.press('Tab');
        texts.push(await page.evaluate(() => document.activeElement.textContent.trim()));
      }
      expect(texts).toEqual(site.routes.map((r) => r.label));
      await expect(menu.locator('a', { hasText: /^CV$/ })).toHaveAttribute('href', '/cv.pdf');
      await expect(menu.locator('a[aria-current="page"]')).toHaveText('Contact');
    });

    test('every menu destination loads', async ({ page }) => {
      for (const r of site.routes.filter((x) => !(x.navHref ?? '').endsWith('.pdf'))) {
        await page.goto('/');
        await page.locator('details.menu summary').click();
        await page.locator('details.menu a', { hasText: new RegExp(`^${r.label}$`) }).click();
        await expect(page).toHaveURL(new RegExp(r.href.replace(/\//g, '\\/') + '$'));
        await expect(page.locator('h1')).toHaveCount(1);
      }
    });

    test('no menu JavaScript was added: the only script is the theme script, and there is no Escape or outside-tap handler', async ({ page }) => {
      await page.goto('/');
      expect(await page.locator('script[src]').count()).toBe(0);
      expect(await page.locator('script').count()).toBe(1);
      expect(await page.locator('script').first().textContent()).toContain('localStorage');
      const menu = page.locator('details.menu');
      await menu.locator('summary').click();
      await page.keyboard.press('Escape');
      await expect(menu).toHaveAttribute('open', ''); // the menu closes only through its own button
    });
  });
});

test.describe('no horizontal overflow at 320, 375, 390, 768 and 1280px', () => {
  for (const width of WIDTHS) {
    test(`${width}px: every page, and the mobile menu when open`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const p of PAGES) {
        await page.goto(p);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), p).toBeLessThanOrEqual(0);
        const summary = page.locator('details.menu summary');
        if (await summary.isVisible()) {
          await summary.click();
          expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), p + ' (menu open)').toBeLessThanOrEqual(0);
        }
      }
    });
  }
});

test('/site-quality/ is still a 404 and is in no navigation', async ({ page }) => {
  expect((await page.goto('/site-quality/')).status()).toBe(404);
  await page.goto('/');
  await expect(page.locator('nav a[href*="site-quality"]')).toHaveCount(0);
});
