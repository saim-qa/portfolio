import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { site } from '../src/data/site.mjs';

const ORIGIN = 'http://127.0.0.1:4321';
const MARKS = ['Observed', 'Static count', 'CI record', 'CV-stated', 'Limitation / not measured'];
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
    expect(h2).toEqual(expect.arrayContaining(['What I test', 'Selected work', 'Experience in brief', 'Contact']));
  });

  test('approved copy appears exactly as reviewed', async ({ page }) => {
    await page.goto('/');
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    const must = [
      site.profile.intro, site.profile.strip, site.preview.notice, site.preview.basis, site.preview.linkText,
      'The repository includes automated accessibility, link and privacy checks.',
      "The automated answer-path tests use a fake or mocked model, and Ollama is never contacted. They check the structure and safety of the answer path, not whether a real model's answers are correct. A valid citation number shows only that a supplied passage was cited, not that it supports the answer.",
      'Not measured here: these are counts of what is written, not of runs or passes. No execution results are claimed on this page.',
      'As of commit b3af7d7, 2026-12-10.', 'As of commit eb2a0c9, 2026-12-02.',
      ...site.capabilities.flatMap((c) => [c.heading, ...c.pointers.map((p) => p.text)]),
      ...site.roles.map((r) => r.summary),
    ];
    for (const s of must) expect(body, s.slice(0, 60)).toContain(s.replace(/\s+/g, ' '));
    // headline numbers
    for (const n of ['56', '24 + 12', '4', '18', '77']) expect(await page.locator('.result__num', { hasText: new RegExp(`^${n.replace('+', '\\+')}$`) }).count(), n).toBe(1);
  });

  test('the FinTech 77 is labelled as a static count of pm.test blocks, with no CI claim', async ({ page }) => {
    await page.goto('/');
    const fin = page.locator('article.project--supporting');
    const r77 = fin.locator('.result', { hasText: '77' });
    await expect(r77).toContainText('pm.test blocks');
    await expect(r77).toContainText('Static count');
    await expect(r77).toContainText('Counted statically');
    await expect(fin).not.toContainText(/CI record|Newman|passed|green/i);
  });

  test('the mocked-model limitation is explicit in the RAG panel and the capability index', async ({ page }) => {
    await page.goto('/');
    const rag = page.locator('article.project--flagship .limit');
    await expect(rag).toContainText('fake or mocked model');
    await expect(rag).toContainText('Ollama is never contacted');
    await expect(rag).toContainText('Limitation / not measured');
    await expect(page.locator('.pointer', { hasText: 'fake model; there is no real-model evaluation' })).toHaveCount(1);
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

  test('content rules: no unseen / 817 / Python / excluded claims / confidential names list items', async ({ page }) => {
    await page.goto('/');
    const text = await page.locator('body').innerText();
    for (const re of [/unseen/i, /\b817\b/, /python/i, /99\.[78]/, /500\s?K\+/i, /200\+\s*test case/i, /\b95\s?%/, /15 Postman/i, /open to (work|opportunit)/i]) {
      expect(text, String(re)).not.toMatch(re);
    }
  });

  test('every claim carries an evidence mark, a source and a basis', async ({ page }) => {
    await page.goto('/');
    for (const sel of ['.result', '.pointer', '.strip', '.limit', '.role']) {
      const items = page.locator(sel);
      const n = await items.count();
      expect(n, sel).toBeGreaterThan(0);
      for (let i = 0; i < n; i++) {
        const t = await items.nth(i).innerText();
        expect(t, `${sel} #${i} mark`).toMatch(new RegExp(MARKS.map((m) => m.replace('/', '\\/')).join('|')));
        expect(t, `${sel} #${i} source`).toMatch(/Source:/);
        if (sel !== '.role') expect(t, `${sel} #${i} basis`).toMatch(/Basis:/);
      }
    }
    const used = await page.locator('.mark').allTextContents();
    for (const m of used) expect(MARKS).toContain(m.replace(/^[●◆■○▲]\s*/, '').trim());
  });

  test('hero preview: three approved counts from the typed data, marked static, framed as counts not results', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto('/');
    const pv = page.locator('aside.pv');
    await expect(pv).toBeVisible();
    const rag = site.projects[0];
    for (const f of rag.facts) {
      const row = pv.locator('.pv__row', { hasText: f.label });
      await expect(row).toHaveCount(1);
      await expect(row.locator('.pv__num')).toHaveText(f.value);
      await expect(row).toContainText('Static count');
    }
    await expect(pv).toContainText(site.preview.notice);
    await expect(pv).toContainText(/Source:.*golden_questions\.json.*commit b3af7d7/);
    await expect(pv).toContainText('Basis:');
    // not presented as an architecture figure or as results
    await expect(page.locator('.plate, #fig-1')).toHaveCount(0);
    expect((await pv.innerText())).not.toMatch(/passed|pass rate|coverage|architecture/i);
    // the in-page link lands on the full RAG panel
    await pv.getByRole('link').click();
    await expect(page).toHaveURL(/#flagship-project$/);
    await expect(page.locator('#flagship-project')).toBeInViewport();
  });

  test('CV-stated and project-evidence pointers are visibly distinguished', async ({ page }) => {
    await page.goto('/');
    const cv = await page.locator('.pointer--cv').first().evaluate((el) => getComputedStyle(el).borderLeftStyle);
    const pr = await page.locator('.pointer--project').first().evaluate((el) => getComputedStyle(el).borderLeftStyle);
    expect(cv).toBe('dotted');
    expect(pr).toBe('solid');
    expect(await page.locator('.pointer--cv').count()).toBe(5);
    expect(await page.locator('.pointer--project').count()).toBe(5);
  });

  test('dataset strips have a text alternative and the right number of cells', async ({ page }) => {
    await page.goto('/');
    const strips = page.locator('.strip');
    await expect(strips).toHaveCount(2);
    const defs = site.projects[0].strips;
    for (let i = 0; i < defs.length; i++) {
      const bar = strips.nth(i).locator('.strip__bar');
      await expect(bar).toHaveAttribute('role', 'img');
      await expect(bar).toHaveAttribute('aria-label', defs[i].summary);
      expect(await bar.locator('.cell').count()).toBe(defs[i].total);
    }
  });
});

test.describe('links and navigation', () => {
  test('unbuilt destinations are non-interactive text; only approved links exist', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto('/');
    for (const r of site.routes.filter((x) => x.id !== 'site-quality')) {
      if (r.built) {
        await expect(page.locator('nav.nav--wide a', { hasText: new RegExp(`^${r.label}$`) })).toHaveAttribute('href', r.href);
        await expect(page.locator('nav.nav--wide .pending', { hasText: r.label })).toHaveCount(0);
      } else {
        await expect(page.locator('nav.nav--wide .pending', { hasText: r.label })).toHaveCount(1);
        await expect(page.locator('nav.nav--wide a', { hasText: r.label })).toHaveCount(0);
      }
    }
    const hrefs = await page.locator('a[href]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    const builtHrefs = site.routes.filter((r) => r.built).map((r) => r.href);
    const allowed = new Set(['/', '#main', '#flagship-project', ...builtHrefs, `mailto:${site.contact.email}`, `tel:${site.contact.phoneHref}`, site.contact.linkedin, site.contact.github]);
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
      if (name === 'desktop') expect(seen.slice(2, 7)).toEqual(['Experience', 'RAG QA Lab', 'FinTech Ledger', 'CV', 'Contact']);
      else expect(seen[2]).toMatch(/^Menu/);
      // the hero preview's in-page link, the contact details and the footer link are all reachable
      expect(seen.some((t) => t.startsWith('Full breakdown'))).toBe(true);
      expect(seen).toContain(site.contact.email);
      expect(seen[seen.length - 1]).toBe('Site quality');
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
    expect(await page.locator('script').count()).toBe(0);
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

for (const scheme of SCHEMES) {
  test.describe(`${scheme} mode`, () => {
    test.use({ colorScheme: scheme });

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
        for (const el of await page.locator('.result__num, .pv__num').all()) {
          const lines = await el.evaluate((n) => { const r = n.getBoundingClientRect(); return Math.round(r.height / parseFloat(getComputedStyle(n).lineHeight)); });
          expect(lines).toBe(1);
        }
        // a numeral must never run into its label
        for (const row of await page.locator('.pv__row, .result').all()) {
          const gap = await row.evaluate((r) => { const n = r.querySelector('.pv__num, .result__num').getBoundingClientRect(); const l = r.querySelector('.pv__label, .result__label').getBoundingClientRect(); const side = Math.abs(l.top - n.top) < n.height; return side ? l.left - n.right : 999; });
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

test('forced-colors: strip cells keep a visible border and the page still renders', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/');
  const cell = page.locator('.cell--probe').first();
  expect(await cell.evaluate((el) => parseFloat(getComputedStyle(el).borderTopWidth))).toBeGreaterThanOrEqual(1);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
