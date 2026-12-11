import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createHash } from 'node:crypto';
import { site } from '../src/data/site.mjs';
import { cv } from '../src/data/cv.mjs';
import { REF_BASIS, STATED_BASIS, CI_BASIS } from '../src/data/case-studies/common.mjs';

const DESKTOP = { width: 1280, height: 900 };
const MOBILE = { width: 375, height: 812 };
const NAME = site.profile.name;
const PAGES = [
  { path: '/experience/', meta: site.pages.experience, nav: 'Experience' },
  { path: '/cv/', meta: site.pages.cv, nav: 'CV' },
  { path: '/contact/', meta: site.pages.contact, nav: 'Contact' },
  { path: '/site-quality/', meta: site.pages.siteQuality, nav: null },
  { path: '/projects/rag-qa-lab/', meta: site.caseStudies.ragQaLab, nav: 'RAG QA Lab' },
  { path: '/projects/fintech-ledger/', meta: site.caseStudies.fintechLedger, nav: 'FinTech Ledger' },
];
const mainText = async (page) => (await page.locator('main').innerText()).replace(/\s+/g, ' ');

for (const p of PAGES) {
  test.describe(`${p.path} structure`, () => {
    test('title, description, canonical, one h1, landmarks, no client JS', async ({ page }) => {
      const scripts = [];
      page.on('request', (r) => r.resourceType() === 'script' && scripts.push(r.url()));
      await page.setViewportSize(DESKTOP);
      await page.goto(p.path);
      await expect(page).toHaveTitle(`${p.meta.title} | ${NAME}`);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', p.meta.description);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://saim-qa.github.io${p.path}`);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(p.meta.h1);
      await expect(page.getByRole('banner')).toBeVisible();
      await expect(page.getByRole('main')).toBeVisible();
      await expect(page.getByRole('contentinfo')).toBeVisible();
      expect(scripts).toEqual([]);
      expect(await page.locator('script').count()).toBe(0);
    });

    test('the current page is marked in the navigation (or footer)', async ({ page }) => {
      await page.setViewportSize(DESKTOP);
      await page.goto(p.path);
      if (p.nav) {
        await expect(page.locator('nav.nav--wide a[aria-current="page"]')).toHaveText(p.nav);
        await expect(page.locator('nav.nav--wide a[aria-current="page"]')).toHaveCount(1);
      } else {
        await expect(page.locator('nav.nav--wide a[aria-current]')).toHaveCount(0);
        await expect(page.locator('footer a', { hasText: 'Site quality' })).toHaveAttribute('href', '/site-quality/');
      }
    });

    test('no console errors or third-party requests; excluded content absent', async ({ page }) => {
      const errors = [], external = [];
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1:4321')) external.push(r.url()); });
      await page.goto(p.path);
      await page.waitForLoadState('networkidle');
      expect(errors).toEqual([]);
      expect(external).toEqual([]);
      const text = await page.locator('body').innerText();
      for (const re of [/python/i, /unseen/i, /\b817\b/, /99\.[78]/, /500\s?K\+/i, /open to (work|opportunit)/i, /15 Postman/i]) expect(text, String(re)).not.toMatch(re);
    });

    for (const scheme of ['light', 'dark']) {
      test.describe(`${scheme}`, () => {
        test.use({ colorScheme: scheme });
        for (const [name, viewport] of [['desktop', DESKTOP], ['mobile', MOBILE]]) {
          test(`axe: no violations (${name}) — automated only, not a conformance claim`, async ({ page }) => {
            await page.setViewportSize(viewport);
            await page.goto(p.path);
            const results = await new AxeBuilder({ page }).analyze();
            expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
          });
        }
        for (const width of [320, 375, 768, 1280]) {
          test(`reflows at ${width}px with no horizontal scrolling`, async ({ page }) => {
            await page.setViewportSize({ width, height: 900 });
            await page.goto(p.path);
            expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
          });
        }
      });
    }
  });
}

test.describe('/experience/ content', () => {
  test('five self-reported figures, each CV-stated with a source and basis', async ({ page }) => {
    await page.goto('/experience/');
    const figs = page.locator('.fig');
    await expect(figs).toHaveCount(5);
    expect(await figs.locator('.fig__num').allTextContents()).toEqual(['5+', '6', '15+', '12+', '10K+']);
    for (let i = 0; i < 5; i++) {
      const t = await figs.nth(i).innerText();
      expect(t).toContain('CV-stated');
      expect(t).toMatch(/Source:/);
      expect(t).toMatch(/Basis: Self-reported/);
    }
    await expect(page.getByText('None is independently shown here', { exact: false })).toBeVisible();
  });

  test('three roles in order with exact titles and dates; evidence is stated once per role', async ({ page }) => {
    await page.goto('/experience/');
    const heads = await page.locator('.role-sec h2').allTextContents();
    expect(heads).toEqual(site.roles.map((r) => r.org));
    const meta = await page.locator('.role-sec__meta').allInnerTexts();
    site.roles.forEach((r, i) => { expect(meta[i]).toContain(r.title); expect(meta[i]).toContain(r.dates); });
    const groups = page.locator('.group');
    expect(await groups.count()).toBe(site.experience.details.reduce((n, d) => n + d.groups.length, 0));
    await expect(page.locator('.group .basis')).toHaveCount(0); // not repeated per group
    const roles = page.locator('.role-sec');
    await expect(roles).toHaveCount(3);
    for (const r of await roles.all()) {
      const b = await r.locator('.role-sec__head .basis').innerText();
      expect(b).toMatch(/CV-stated/);
      expect(b).toMatch(/Source: CV, .+ role/);
      expect(b).toMatch(/Basis: Summarised and condensed/);
    }
  });

  test('no management implication, no figures beyond the five approved, no Python', async ({ page }) => {
    await page.goto('/experience/');
    const text = await mainText(page);
    expect(text).toContain('Work with a QA team of 6 engineers');
    expect(text).not.toMatch(/\b(manage[sd]?|managing|manager|led a team|head of)\b/i);
    const tokens = (text.match(/(?<![A-Za-z0-9])\d[\d,.]*(?:K\+|\+|%)?/g) ?? []).filter((t) => !['5+', '6', '15+', '12+', '10K+', '2015', '2019', '2020', '2021', '2023', '2024'].includes(t));
    expect(tokens).toEqual([]);
    expect(text).not.toMatch(/python/i);
  });

  test('training: Neo4j GraphAcademy named, others by exact title only; Testworthy title exact', async ({ page }) => {
    await page.goto('/experience/');
    const items = await page.locator('#training .plain li').allInnerTexts();
    expect(items).toHaveLength(4);
    expect(items[0].replace(/\s+/g, ' ')).toBe('Neo4j & LLM Fundamentals Neo4j GraphAcademy');
    expect(items.slice(1).map((s) => s.trim())).toEqual(['Test Automation with Cypress', 'API Test Automation with Postman', 'Test Case Management with Testworthy']);
    expect(await page.locator('#training').innerText()).not.toMatch(/(Coursera|Udemy|LinkedIn Learning|certificate)/i);
  });

  test('education and skills are present; skills name only roles the CV ties them to', async ({ page }) => {
    await page.goto('/experience/');
    await expect(page.locator('#education .plain li')).toHaveCount(2);
    await expect(page.locator('#skills .skills li')).toHaveCount(site.experience.skills.rows.length);
    await expect(page.locator('#skills')).toContainText('Also listed in the CV’s skills section');
    const selenium = page.locator('#skills li', { hasText: 'Selenium automation' });
    await expect(selenium).toContainText('Alliance Tech');
    await expect(selenium).not.toContainText('TeamSolve');
  });
});

test.describe('/cv/ and the published PDF', () => {
  test('the download link points at /cv.pdf and the page shows its facts', async ({ page }) => {
    await page.goto('/cv/');
    const link = page.getByRole('link', { name: site.pages.cv.downloadLabel });
    await expect(link).toHaveAttribute('href', '/cv.pdf');
    const text = await mainText(page);
    expect(text).toContain(cv.sha256);
    expect(text).toContain(`PDF, ${cv.pages} pages, ${Math.round(cv.bytes / 1024)} KB`);
    expect(text).toContain('This is my original CV, published unchanged.');
    expect(text).toContain('document metadata have been preserved');
    await expect(page.locator('.limit')).toContainText('may contain self-reported figures beyond the five');
    expect(await page.locator('a[href$=".pdf"]').count()).toBe(1);
  });

  test('/cv.pdf is served as a PDF and is byte-identical to the pinned original', async ({ request }) => {
    const res = await request.get('/cv.pdf');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toMatch(/application\/pdf/);
    const body = await res.body();
    expect(body.length).toBe(cv.bytes);
    expect(createHash('sha256').update(body).digest('hex')).toBe(cv.sha256);
    expect(body.subarray(0, 5).toString()).toBe('%PDF-');
  });

  test('the public-edition file and the old cv.pdf are not served under any name', async ({ request }) => {
    for (const p of ['/Saim-Abdul-Qudoos-Senior-QA-Engineer-CV.pdf', '/public/cv.pdf', '/reference/Saim%20Resume%20-%20SQA%205%20Years.pdf']) {
      expect((await request.get(p)).status(), p).toBe(404);
    }
  });
});

test.describe('/contact/', () => {
  test('shows exactly the approved details, no form, no contact band duplicate', async ({ page }) => {
    await page.goto('/contact/');
    await expect(page.locator('a[href^="mailto:"]')).toHaveAttribute('href', `mailto:${site.contact.email}`);
    await expect(page.locator('a[href^="tel:"]')).toHaveAttribute('href', `tel:${site.contact.phoneHref}`);
    await expect(page.locator('main a[href^="https://"]')).toHaveCount(2);
    await expect(page.locator('main a[href="https://github.com/saim-qa"]')).toHaveCount(1);
    await expect(page.locator('form, input, textarea, button')).toHaveCount(0);
    await expect(page.locator('section.contact')).toHaveCount(0);
    for (const a of await page.locator('main a[href^="http"]').all()) expect(await a.getAttribute('rel')).toContain('noopener');
  });

  test('Home keeps its contact section', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('section.contact')).toHaveCount(1);
  });
});

test.describe('/site-quality/', () => {
  test('describes every check with a path, a limit and evidence; checks are source references, never results', async ({ page }) => {
    await page.goto('/site-quality/');
    const checks = page.locator('.check');
    await expect(checks).toHaveCount(site.quality.checks.length);
    for (const [i, c] of site.quality.checks.entries()) {
      const t = (await checks.nth(i).innerText()).replace(/\s+/g, ' ');
      expect(t).toContain(c.name);
      expect(t).toContain(c.path);
      expect(t).toContain('What it cannot show.');
      expect(t).not.toContain('Static count');
    }
    const ref = (await page.locator('#checks .section__head').innerText()).replace(/\s+/g, ' ');
    expect(ref).toContain('Implementation reference');
    expect(ref).toMatch(/Source:/);
    expect(ref).toMatch(/Basis:/);
    await expect(page.locator('.check .basis')).toHaveCount(0);
  });

  test('is honest: local runs, a staging-only GitHub run, nothing claimed for production; no CI badge, counts, compliance claims or links', async ({ page }) => {
    await page.goto('/site-quality/');
    const text = await mainText(page);
    expect(text).toContain('Run on GitHub: the GitHub Actions workflow has run, and the live smoke check has run against the staging deployment');
    expect(text).toContain('This page cites no run records');
    expect(text).toContain('Implemented:');
    expect(text).toContain('Run locally:');
    expect(text).toContain('Not yet run: the live smoke check against production. Only staging has been deployed; production has not.');
    expect(text).toContain('Run against the staging deployment only');
    expect(text).toContain('Repository paths are shown as text and are not linked from this page.');
    expect(text).not.toMatch(/never run|nothing has been deployed/i);
    expect(text).toContain('the 404 page deliberately has none');
    expect(text).toContain('on Home only');
    expect(text).toContain('Limitation / not measured');
    expect(text).not.toMatch(/\bWCAG\b/);
    expect(text).not.toMatch(/\b(passed|passing|green)\b/i);
    expect(text).not.toMatch(/\b(92|107|42)\b/); // no historical test counts without saved logs
    expect(text).not.toMatch(/compliant|conforms? to/i);
    await expect(page.locator('main img, main svg')).toHaveCount(0);
    await expect(page.locator('main a')).toHaveCount(0); // repository paths stay text, as the page says
    await expect(page.locator('#not-done li')).toHaveCount(site.quality.notYetDone.length);
  });
});

test.describe('404 page', () => {
  test('an unknown address returns 404 with the custom page, a Home link and noindex', async ({ page }) => {
    const res = await page.goto('/definitely/not/here/');
    expect(res.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(site.pages.notFound.h1);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page).toHaveTitle(`${site.pages.notFound.title} | ${NAME}`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    const home = page.getByRole('link', { name: site.pages.notFound.homeLabel });
    await expect(home).toHaveAttribute('href', '/');
    for (const href of ['/experience/', '/cv/', '/contact/']) await expect(page.locator(`main a[href="${href}"]`)).toHaveCount(1);
    await expect(page.locator('main a[href^="/projects/"]')).toHaveCount(0);
    await expect(page.locator('section.contact')).toHaveCount(0);
  });

  test('the way back to Home works by keyboard and from a deep path (absolute links)', async ({ page }) => {
    await page.goto('/a/very/deep/missing/path/');
    await page.keyboard.press('Tab'); // skip link
    await page.keyboard.press('Tab'); // wordmark
    await page.keyboard.press('Tab'); // first nav item
    const home = page.getByRole('link', { name: site.pages.notFound.homeLabel });
    await home.focus();
    await expect(home).toBeFocused();
    expect(await home.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/127\.0\.0\.1:4321\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(site.profile.headline);
  });

  test('styles and fonts load on a deep 404 path', async ({ page }) => {
    const failed = [];
    page.on('response', (r) => { if (/\.(css|woff2)$/.test(r.url()) && r.status() !== 200) failed.push(r.url()); });
    await page.goto('/a/very/deep/missing/path/');
    await page.evaluate(() => document.fonts.ready);
    expect(failed).toEqual([]);
    const font = await page.locator('h1').evaluate((el) => getComputedStyle(el).fontFamily);
    expect(font).toContain('Newsreader');
  });

  for (const scheme of ['light', 'dark']) {
    test.describe(`${scheme}`, () => {
      test.use({ colorScheme: scheme });
      for (const [name, viewport] of [['desktop', DESKTOP], ['mobile', MOBILE]]) {
        test(`axe: no violations (${name})`, async ({ page }) => {
          await page.setViewportSize(viewport);
          await page.goto('/missing-page/');
          const results = await new AxeBuilder({ page }).analyze();
          expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
        });
      }
      for (const width of [320, 375, 768, 1280]) {
        test(`reflows at ${width}px`, async ({ page }) => {
          await page.setViewportSize({ width, height: 900 });
          await page.goto('/missing-page/');
          expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
        });
      }
    });
  }
});

test.describe('navigation and keyboard on the new pages', () => {
  test('mobile menu lists the five destinations, all of them links now that both case studies are built', async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto('/experience/');
    await page.locator('details.menu summary').click();
    const items = page.locator('details.menu li');
    await expect(items).toHaveCount(5);
    await expect(page.locator('details.menu a')).toHaveCount(5);
    await expect(page.locator('details.menu a[aria-current="page"]')).toHaveText('Experience');
    await expect(page.locator('details.menu .pending')).toHaveCount(0);
  });

  for (const p of PAGES) {
    test(`${p.path}: every focusable control has a ≥2px ring and a 44px target; skip link works`, async ({ page }) => {
      await page.setViewportSize(DESKTOP);
      await page.goto(p.path);
      const seen = [];
      for (let i = 0; i < 40; i++) {
        await page.keyboard.press('Tab');
        if (await page.evaluate(() => document.activeElement === document.body)) break;
        const info = await page.evaluate(() => {
          const el = document.activeElement; const s = getComputedStyle(el); const b = el.getBoundingClientRect();
          return { text: (el.textContent || '').trim().slice(0, 24), outline: s.outlineStyle, w: parseFloat(s.outlineWidth), h: b.height, visible: b.width > 0 && b.height > 0 };
        });
        seen.push(info.text);
        expect(info.visible, info.text).toBe(true);
        expect(info.outline, info.text).not.toBe('none');
        expect(info.w, info.text).toBeGreaterThanOrEqual(2);
        expect(info.h, `${info.text} height`).toBeGreaterThanOrEqual(44);
      }
      expect(seen[0]).toBe('Skip to content');
      expect(seen[1]).toBe(NAME);
      expect(seen.length).toBeLessThan(40);
      await page.goto(p.path);
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/#main$/);
    });
  }
});

// ---- case studies ----
const STUDIES = [
  { key: 'ragQaLab', path: '/projects/rag-qa-lab/' },
  { key: 'fintechLedger', path: '/projects/fintech-ledger/' },
];
const AI_TALK = /\b(AI[- ]assist\w*|ChatGPT|Claude|Copilot|Codex|generated by an? (AI|LLM))\b/i;

test.describe('case studies: shared structure and provenance', () => {
  for (const s of STUDIES) {
    const study = site.caseStudies[s.key];
    test.describe(s.path, () => {
      test('numbered sections, contents list, limitations and claims-not-made all present and in data order', async ({ page }) => {
        await page.goto(s.path);
        const ids = [...study.sections.map((x) => x.id), 'limitations', 'not-claimed'];
        expect(await page.locator('section.cs-sec').evaluateAll((els) => els.map((e) => e.id))).toEqual(ids);
        const toc = await page.locator('.cs-toc a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
        expect(toc).toEqual(ids.map((i) => '#' + i));
        for (const i of ids) await expect(page.locator('#' + i + ' h2')).toHaveCount(1);
        await expect(page.locator('.cs-limit')).toHaveCount(study.limitations.items.length);
        await expect(page.locator('.cs-not li')).toHaveCount(study.notClaimed.items.length);
        await expect(page.locator('.cs-tier')).toHaveCount(3);
        await expect(page.locator('.cs-asof')).toContainText('As of commit ' + study.asOf.commit);
        await expect(page.locator('.cs-scope')).toHaveText(study.scope);
        for (const b of [REF_BASIS, STATED_BASIS, CI_BASIS].filter((x) => (s.key === 'ragQaLab' ? x !== CI_BASIS : true))) await expect(page.locator('.cs-stdbasis')).toContainText(b);
      });

      test('every claim, figure and limitation carries evidence: its own or its group’s', async ({ page }) => {
        await page.goto(s.path);
        for (const g of await page.locator('.cs-claims').all()) {
          const shared = await g.locator(':scope > .basis').count();
          for (const c of await g.locator('.cs-claim').all()) expect((await c.locator('.basis').count()) + shared, 'a claim with no evidence').toBeGreaterThan(0);
        }
        for (const g of await page.locator('.cs-figures').all()) {
          const shared = await g.locator(':scope > .basis').count();
          for (const c of await g.locator('.result').all()) expect((await c.locator('.basis').count()) + shared, 'a figure with no evidence').toBeGreaterThan(0);
        }
        for (const l of await page.locator('.cs-limit').all()) {
          const t = await l.innerText();
          expect(t).toMatch(/Limitation \/ not measured/);
          expect(t).toMatch(/Source:/);
        }
        // a line shows its source and, unless its basis is one of the three standard sentences stated once in the reading guide, its own basis
        const std = (await page.locator('.cs-stdbasis').innerText()).replace(/\s+/g, ' ');
        for (const el of await page.locator('main .basis').all()) {
          const t = (await el.innerText()).replace(/\s+/g, ' ');
          expect(t).toMatch(/Source: .+/);
          if (!/Basis:/.test(t)) {
            expect(t.length, 'a source-only line must be short').toBeLessThan(260);
            expect(std).toMatch(/Run result|Implementation reference|Limitation/);
          }
        }
        for (const b of [REF_BASIS, STATED_BASIS, CI_BASIS]) {
          const n = await page.locator('main .basis__why', { hasText: b }).count();
          expect(n, 'the standard basis is not repeated on each line: ' + b).toBe(0);
        }
      });

      test('the mark legend lists only the evidence classes the page uses', async ({ page }) => {
        await page.goto(s.path);
        const legend = (await page.locator('.cs-marks').innerText()).replace(/\s+/g, ' ');
        // count the marks used in the content itself, not the legend's own entries
        const inContent = (cls) => page.evaluate((c) => [...document.querySelectorAll('main .mark--' + c)].filter((e) => !e.closest('.cs-marks')).length, cls);
        for (const cls of ['ci', 'observed', 'static', 'ref', 'limit']) {
          const used = cls === 'limit' || (await inContent(cls)) > 0; // every page has a limitations section
          const label = { ci: 'CI record', observed: 'Observed', static: 'Static count', ref: 'Implementation reference', limit: 'Limitation / not measured' }[cls];
          expect(legend.includes(label), cls + ' legend entry must match use').toBe(used);
        }
      });

      test('no AI-tool statement, no excluded claims, no execution totals', async ({ page }) => {
        await page.goto(s.path);
        const text = await mainText(page);
        expect(text).not.toMatch(AI_TALK);
        for (const re of [/\b817\b/, /unseen/i, /python/i, /\bk6\b/i, /\b(WCAG|compliant)\b/i, /\bCI\s+(passed|passing|green|badge)\b/i, /99\.[78]/, /500\s?K\+/i, /open to (work|opportunit)/i]) expect(text, String(re)).not.toMatch(re);
        await expect(page.locator('main img, main svg')).toHaveCount(0);
      });

      test('external links: https, rel=noopener, and only the approved ones', async ({ page }) => {
        await page.goto(s.path);
        const links = await page.locator('main a[href^="http"]').evaluateAll((as) => as.map((a) => [a.getAttribute('href'), a.getAttribute('rel')]));
        for (const [href, rel] of links) { expect(href).toMatch(/^https:\/\//); expect(rel).toContain('noopener'); }
        const allowed = s.key === 'ragQaLab'
          ? []
          : [study.repo.url, ...new Set(study.sections.flatMap((x) => x.blocks).filter((b) => b.type === 'runs').flatMap((b) => [b.evidence.permalink, ...b.featured.map((f) => f.evidence.permalink)]))];
        expect(new Set(links.map(([h]) => h))).toEqual(new Set(allowed));
      });
    });
  }
});

test.describe('RAG QA Lab case study: content decisions', () => {
  test('baseline figures are labelled as recorded local results; the split is a frozen evaluation split', async ({ page }) => {
    await page.goto('/projects/rag-qa-lab/');
    const text = await mainText(page);
    for (const f of ['23/36', '33/36', '0.875', '0.75', '24 + 12']) expect(text, f).toContain(f);
    expect(text).toContain('frozen evaluation split');
    expect(text).toMatch(/not publicly available/);
    expect(text).toMatch(/not general performance guarantees/);
    expect(text).not.toMatch(/\b(blind|independent) (test|evaluation)\b/i);
    expect(text).toContain('f69ca856dbef2144079164981296dde42a423bd0bcf90725d5c8cbfc50fa930d');
    expect((await page.locator('#retrieval-baseline .cs-figures .mark--observed').count())).toBeGreaterThan(0);
  });

  test('the answer path is explicit about the fake model, citations and the absence of real-model evaluation', async ({ page }) => {
    await page.goto('/projects/rag-qa-lab/');
    const text = await mainText(page);
    expect(text).toContain('In these tests the model is a fake.');
    expect(text).toContain('No real model was evaluated.');
    expect(text).toMatch(/does not measure correctness, faithfulness, groundedness or hallucination|do not measure correctness, faithfulness, groundedness or hallucination/);
    expect(text).toMatch(/valid citation number only shows that the number was one of the passages supplied, not that the passage supports the answer/);
    expect(text).toContain('No execution total is published');
    expect(await page.locator('main .mark--ci').count()).toBe(0);
    await expect(page.locator('main a[href^="http"]')).toHaveCount(0); // no repository link: the repository is private
  });

  test('the request path is a seven-step rail that marks the fake-model boundary', async ({ page }) => {
    await page.goto('/projects/rag-qa-lab/');
    const steps = page.locator('.pipe__step');
    await expect(steps).toHaveCount(7);
    expect(await page.locator('.pipe__n').allTextContents()).toEqual(['1', '2', '3', '4', '5', '5b', '6']);
    await expect(page.locator('.pipe__step--boundary')).toHaveCount(1);
    await expect(page.locator('.pipe__step--boundary')).toContainText('model is a fake');
  });

  test('Home counts and the case study agree: the same dataset breakdown, not retyped', async ({ page }) => {
    await page.goto('/projects/rag-qa-lab/');
    const nums = await page.locator('#question-set .result__num').allTextContents();
    expect(nums).toEqual(['56', '24 + 12', '4']);
    await expect(page.locator('#question-set .strip')).toHaveCount(2);
  });
});

test.describe('FinTech Ledger case study: content decisions', () => {
  test('18 requests and 77 pm.test blocks are static counts; the groups add up', async ({ page }) => {
    await page.goto('/projects/fintech-ledger/');
    const text = await mainText(page);
    expect(await page.locator('#api-automation .result__num').allTextContents()).toEqual(['18', '77']);
    expect(text).toContain('They are not executed totals.');
    const groups = page.locator('.cs-group');
    await expect(groups).toHaveCount(6);
    let reqs = 0, tests = 0;
    for (const g of await groups.all()) {
      const t = (await g.locator('.cs-group__n').innerText()).replace(/\s+/g, ' ');
      const m = t.match(/(\d+) requests? · (\d+) pm\.test/i);
      reqs += Number(m[1]); tests += Number(m[2]);
    }
    expect([reqs, tests]).toEqual([18, 77]);
  });

  test('idempotency coverage is stated precisely: same-key conflicts covered, same-payload replay not', async ({ page }) => {
    await page.goto('/projects/fintech-ledger/');
    const yes = (await page.locator('.cover__col--yes').innerText()).replace(/\s+/g, ' ');
    const no = (await page.locator('.cover__col--no').innerText()).replace(/\s+/g, ' ');
    expect(yes).toContain('same key reused with a different payload');
    expect(yes).toContain('409');
    expect(no).toContain('Replay of the same key with the same payload');
    expect(no).toContain('no record of that check is in the repository');
    expect(yes).not.toMatch(/replay/i);
  });

  test('CI history: 14 runs, 13 succeeded and 1 deliberate failure, with permalinks for runs 14, 2 and 3', async ({ page }) => {
    await page.goto('/projects/fintech-ledger/');
    await expect(page.locator('.run')).toHaveCount(14);
    await expect(page.locator('.run--success')).toHaveCount(13);
    await expect(page.locator('.run--failure')).toHaveCount(1);
    await expect(page.locator('.run--failure')).toContainText('#2');
    const hrefs = await page.locator('.frun a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    expect(hrefs).toEqual([
      'https://github.com/saim-qa/fintech-transaction-qa/actions/runs/46875401162',
      'https://github.com/saim-qa/fintech-transaction-qa/actions/runs/46721441282',
      'https://github.com/saim-qa/fintech-transaction-qa/actions/runs/46722430092',
    ]);
    const text = await mainText(page);
    expect(text).toContain('does not publish how many assertions were executed');
    expect(text).toContain('no executed assertion total is claimed here');
    await expect(page.locator('main a[href="https://github.com/saim-qa/fintech-transaction-qa"]')).toHaveCount(1);
  });

  test('scope limits are stated and no testing the project did not do is claimed', async ({ page }) => {
    await page.goto('/projects/fintech-ledger/');
    const limits = (await page.locator('#limitations').innerText()).replace(/\s+/g, ' ');
    expect(limits).toMatch(/no concurrency, load or security testing/);
    expect(limits).toMatch(/Rollback .* not exercised/);
    const notClaimed = (await page.locator('#not-claimed').innerText()).replace(/\s+/g, ' ');
    expect(notClaimed).toMatch(/concurrency, load or security/);
    expect(notClaimed).toMatch(/production-grade/);
    const body = (await mainText(page));
    expect(body).not.toMatch(/\b(load|concurrency|security) testing (was|were|has been) (done|performed|completed)\b/i);
  });
});
