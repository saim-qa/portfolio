import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { site } from '../src/data/site.mjs';

const ORIGIN = 'http://127.0.0.1:4321';
const SCHEMES = ['light', 'dark'];
const DESKTOP = { width: 1280, height: 900 };
const MOBILE = { width: 375, height: 812 };

test.describe('structure and content', () => {
  test('one H1 with the exact headline; landmarks and section headings', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto('/');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(site.profile.headline);
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('main')).toBeVisible();
    await expect(page.getByRole('contentinfo')).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Primary' })).toHaveCount(1); // the other is display:none
    const h2 = await page.locator('main h2, footer h2, section.contact h2').allTextContents();
    expect(h2).not.toContain('What I test');
    expect(h2).toEqual(expect.arrayContaining(['Selected work', 'Experience in brief', 'Contact']));
  });

  test('approved copy appears exactly as reviewed', async ({ page }) => {
    await page.goto('/');
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    const homeFact = (p) => p.facts.find((x) => x.id === p.homeFactId);
    const must = [
      site.profile.intro,
      ...site.projects.flatMap((p) => [p.description, homeFact(p).value, homeFact(p).label]),
      ...site.profile.careerFactIds.flatMap((id) => { const f = site.experience.figures.find((x) => x.id === id); return [f.value, f.label]; }),
      ...site.roles.map((r) => r.summary),
    ];
    for (const t of must) expect(body, t.slice(0, 60)).toContain(t.replace(/\s+/g, ' '));
    expect(homeFact(site.projects[0]).value).toBe('33/36');
    expect(homeFact(site.projects[1]).value).toBe('13/14');
  });

  test('the hero is short, with a CV download and a Contact link, and no removed panels', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto('/');
    expect(site.profile.intro.split(/\s+/).length).toBeLessThanOrEqual(50);
    await expect(page.locator('.hero a.btn')).toHaveText(['Download CV', 'Contact']);
    await expect(page.getByRole('link', { name: 'Download CV' })).toHaveAttribute('href', '/cv.pdf');
    await expect(page.getByRole('link', { name: 'Contact', exact: true }).first()).toBeVisible();
    await expect(page.locator('.hero a.btn', { hasText: 'Contact' })).toHaveAttribute('href', '#contact');
    await expect(page.locator('.hero__facts .result')).toHaveCount(3);
    expect(await page.locator('.hero__facts .result__num').allTextContents()).toEqual(['5+', '15+', '10K+']);
    for (const sel of ['aside.pv', '.index', '.employer', '.quality', '.pointer', '.strip', '.limit', '.asof']) await expect(page.locator(sel), sel).toHaveCount(0);
    await expect(page.getByText('About this site')).toHaveCount(0);
    await expect(page.locator('footer a', { hasText: 'Site quality' })).toHaveCount(0);
  });

  test('each project card shows one stand-out result, with no limitation callout or dataset strip', async ({ page }) => {
    await page.goto('/');
    for (const art of ['article.project--flagship', 'article.project--supporting']) {
      await expect(page.locator(art + ' .result')).toHaveCount(1);
      await expect(page.locator(art + ' .project__more a')).toHaveCount(1);
    }
    await expect(page.locator('article.project--flagship .result')).toContainText('one recorded local run');
    await expect(page.locator('article.project--supporting .result')).toContainText('run #2 failed on purpose');
    await expect(page.locator('article.project--supporting')).not.toContainText(/pm\.test|\b77\b/);
  });

  test('the home page makes no claim about real-model testing either way', async ({ page }) => {
    await page.goto('/');
    const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    expect(text).not.toMatch(/no real[- ]model|never (tested|evaluated)|fake model/i);
  });

  test('RAG is dominant: flagship panel is larger and its title set bigger than FinTech', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto('/');
    const sz = (sel) => page.locator(sel).evaluate((el) => ({ h: el.getBoundingClientRect().height, fs: parseFloat(getComputedStyle(el.querySelector('.project__title')).fontSize) }));
    const rag = await sz('article.project--flagship');
    const fin = await sz('article.project--supporting');
    expect(rag.h).toBeGreaterThan(fin.h * 1.5);
    expect(rag.fs).toBeGreaterThan(fin.fs * 1.5);
  });

  test('content rules: no unseen / 817 / Python / excluded claims', async ({ page }) => {
    await page.goto('/');
    const text = await page.locator('body').innerText();
    for (const re of [/unseen/i, /\b817\b/, /python/i, /99\.[78]/, /500\s?K\+/i, /200\+\s*test case/i, /\b95\s?%/, /15 Postman/i, /open to (work|opportunit)/i]) {
      expect(text, String(re)).not.toMatch(re);
    }
  });

  test('no evidence annotations: no marks, legends, sources, bases or commit hashes', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.mark, .basis, .key, [class*="basis"]')).toHaveCount(0);
    const text = await page.locator('body').innerText();
    for (const re of [/Source:/, /Basis:/, /CV-stated/, /Static count/, /Implementation reference/, /Observed\b/, /CI record/, /not independently/i, /\b(b3af7d7|eb2a0c9)\b/, /golden_questions\.json/]) expect(text, String(re)).not.toMatch(re);
  });



});

test.describe('links and navigation', () => {
  test('unbuilt destinations are non-interactive text; only approved links exist', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto('/');
    for (const r of site.routes) {
      if (r.built) {
        await expect(page.locator('nav.nav--wide a', { hasText: new RegExp(`^${r.label}$`) })).toHaveAttribute('href', r.navHref ?? r.href);
        await expect(page.locator('nav.nav--wide .pending', { hasText: r.label })).toHaveCount(0);
      } else {
        await expect(page.locator('nav.nav--wide .pending', { hasText: r.label })).toHaveCount(1);
        await expect(page.locator('nav.nav--wide a', { hasText: r.label })).toHaveCount(0);
      }
    }
    const hrefs = await page.locator('a[href]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    const builtHrefs = site.routes.filter((r) => r.built).map((r) => r.navHref ?? r.href);
    const allowed = new Set(['/', '#main', '#contact', '/cv.pdf', ...builtHrefs, `mailto:${site.contact.email}`, `tel:${site.contact.phoneHref}`, site.contact.linkedin, site.contact.github]);
    for (const h of hrefs) expect(allowed.has(h), `unexpected link target ${h}`).toBe(true);
    for (const h of builtHrefs) expect(hrefs, `built route ${h} is linked`).toContain(h);
    // both case studies are built: the project panels and the navigation link to them, and nothing is inert any more
    for (const h of ['/projects/rag-qa-lab/', '/projects/fintech-ledger/']) expect(hrefs, h).toContain(h);
    expect([...new Set(hrefs.filter((h) => h.startsWith('/projects/')))].sort()).toEqual(['/projects/fintech-ledger/', '/projects/rag-qa-lab/']);
    await expect(page.locator('.pending')).toHaveCount(0);
  });

  test('external links are https and carry rel=noopener; no repository link on Home', async ({ page }) => {
    await page.goto('/');
    for (const a of await page.locator('a[href^="http"]').all()) {
      expect(await a.getAttribute('href')).toMatch(/^https:\/\//);
      expect(await a.getAttribute('rel')).toContain('noopener');
    }
    expect(await page.locator('a[href*="github.com/saim-qa/"]').count()).toBe(0); // Home links no repository; the RAG repository is private
  });

  test('desktop shows the inline nav; mobile shows the details menu instead', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto('/');
    await expect(page.locator('nav.nav--wide')).toBeVisible();
    await expect(page.locator('details.menu')).toBeHidden();
    await page.setViewportSize(MOBILE);
    await expect(page.locator('nav.nav--wide')).toBeHidden();
    await expect(page.locator('details.menu summary')).toBeVisible();
  });

  test('mobile menu: closed by default, opens by click and by keyboard, lists the five destinations', async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto('/');
    const menu = page.locator('details.menu');
    const items = menu.locator('li');
    await expect(menu).not.toHaveAttribute('open', '');
    await expect(items.first()).toBeHidden();
    await menu.locator('summary').click();
    await expect(menu).toHaveAttribute('open', '');
    await expect(items).toHaveCount(5);
    await expect(items.first()).toBeVisible();
    await menu.locator('summary').click();
    await expect(menu).not.toHaveAttribute('open', '');
    // keyboard from a fresh load: Tab to the summary, Enter opens, Enter closes, Space opens
    await page.goto('/');
    await page.keyboard.press('Tab'); // skip link
    await page.keyboard.press('Tab'); // wordmark
    await page.keyboard.press('Tab'); // theme toggle (sits just before the menu button)
    await page.keyboard.press('Tab'); // summary
    await expect(menu.locator('summary')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(menu).toHaveAttribute('open', '');
    await page.keyboard.press('Enter');
    await expect(menu).not.toHaveAttribute('open', '');
    await page.keyboard.press('Space');
    await expect(menu).toHaveAttribute('open', '');
  });
});

test.describe('keyboard, focus and targets', () => {
  test('skip link is first, becomes visible, and moves to main content', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
  });

  for (const [name, viewport] of [['desktop', DESKTOP], ['mobile', MOBILE]]) {
    test(`${name}: every focusable control shows a ≥2px focus ring and meets a 44px target`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto('/');
      const seen = [];
      for (let i = 0; i < 40; i++) {
        await page.keyboard.press('Tab');
        if (await page.evaluate(() => document.activeElement === document.body)) break;
        const info = await page.evaluate(() => {
          const el = document.activeElement; const s = getComputedStyle(el); const b = el.getBoundingClientRect();
          return { tag: el.tagName, text: (el.textContent || '').trim().slice(0, 24), outline: s.outlineStyle, w: parseFloat(s.outlineWidth), h: b.height, wd: b.width, visible: b.width > 0 && b.height > 0 };
        });
        seen.push(info.text);
        expect(info.visible, info.text).toBe(true);
        expect(info.outline, info.text).not.toBe('none');
        expect(info.w, info.text).toBeGreaterThanOrEqual(2);
        expect(info.h, `${info.text} height`).toBeGreaterThanOrEqual(44);
      }
      // focus order: skip link, wordmark, then the header navigation (or the menu button) in reading order
      expect(seen[0]).toBe('Skip to content');
      expect(seen[1]).toBe(site.profile.name);
      if (name === 'desktop') { expect(seen.slice(2, 7)).toEqual(['Experience', 'RAG QA Lab', 'FinTech Ledger', 'CV', 'Contact']); expect(seen[7]).toMatch(/^Light/); }
      else { expect(seen[2]).toMatch(/^Light/); expect(seen[3]).toMatch(/^Menu/); }
      // the hero buttons and the contact details are reachable
      expect(seen).toContain('Download CV');
      expect(seen).toContain(site.contact.email);
      expect(seen[seen.length - 1]).toBe(site.contact.github.replace('https://', ''));
      expect(seen.length).toBeGreaterThanOrEqual(10);
      expect(seen.length).toBeLessThan(40); // focus leaves the page: the loop ended on its own
    });
  }
});

test.describe('performance and hygiene', () => {
  test('no client JavaScript, no console errors, no third-party requests; fonts load', async ({ page }) => {
    const errors = [], external = [], scripts = [], fonts = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('request', (r) => { if (!r.url().startsWith(ORIGIN)) external.push(r.url()); if (r.resourceType() === 'script') scripts.push(r.url()); });
    page.on('response', (r) => /\.woff2?$/.test(r.url()) && fonts.push(r.status()));
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState('networkidle');
    expect(errors).toEqual([]);
    expect(external).toEqual([]);
    expect(scripts).toEqual([]);
    // Exactly one script: the inline theme script. No external scripts.
    expect(await page.locator('script[src]').count()).toBe(0);
    expect(await page.locator('script').count()).toBe(1);
    expect(await page.locator('script').first().textContent()).toContain('localStorage');
    expect(fonts.length).toBeGreaterThan(0);
    expect(fonts.every((s) => s === 200)).toBe(true);
    const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family).join(' '));
    for (const f of ['Newsreader', 'IBM Plex Sans', 'IBM Plex Mono']) expect(loaded).toContain(f);
  });

  test('staging page carries noindex', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  });
});

// The theme comes from the site's own saved preference, not the OS. Emulate the OPPOSITE OS setting so every
// theme-dependent test also proves the OS setting is ignored.
function useTheme(scheme) {
  test.use({ colorScheme: scheme === 'light' ? 'dark' : 'light' });
  test.beforeEach(async ({ page }) => {
    if (scheme === 'light') await page.addInitScript(() => localStorage.setItem('theme', 'light'));
  });
}

for (const scheme of SCHEMES) {
  test.describe(`${scheme} mode`, () => {
    useTheme(scheme);

    for (const [name, viewport] of [['desktop', DESKTOP], ['mobile', MOBILE]]) {
      test(`axe: no violations (${name}) — automated only, not a WCAG compliance claim`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await page.goto('/');
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
      });
    }

    test('axe: no violations with the mobile menu open', async ({ page }) => {
      await page.setViewportSize(MOBILE);
      await page.goto('/');
      await page.locator('details.menu summary').click();
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
    });

    for (const width of [320, 375, 768, 1280]) {
      test(`${width}px: numerals (including 24 + 12) stay on one line`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto('/');
        for (const el of await page.locator('.result__num').all()) {
          const lines = await el.evaluate((n) => { const r = n.getBoundingClientRect(); return Math.round(r.height / parseFloat(getComputedStyle(n).lineHeight)); });
          expect(lines).toBe(1);
        }
        // a numeral must never run into its label
        for (const row of await page.locator('.result').all()) {
          const gap = await row.evaluate((r) => { const n = r.querySelector('.result__num').getBoundingClientRect(); const l = r.querySelector('.result__label').getBoundingClientRect(); const side = Math.abs(l.top - n.top) < n.height; return side ? l.left - n.right : 999; });
          expect(gap).toBeGreaterThanOrEqual(8);
        }
      });

      test(`reflows at ${width}px with no horizontal scrolling`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto('/');
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow).toBeLessThanOrEqual(0);
      });
    }
  });
}

test('forced-colors: strip cells keep a visible border and the case-study page still renders', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/projects/rag-qa-lab/');
  const cell = page.locator('.cell--probe').first();
  expect(await cell.evaluate((el) => parseFloat(getComputedStyle(el).borderTopWidth))).toBeGreaterThanOrEqual(1);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
