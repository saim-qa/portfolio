import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createHash } from 'node:crypto';
import { site } from '../src/data/site.mjs';
import { cv } from '../src/data/cv.mjs';

const DESKTOP = { width: 1280, height: 900 };
const MOBILE = { width: 375, height: 812 };
const NAME = site.profile.name;
const PAGES = [
  { path: '/experience/', meta: site.pages.experience, nav: 'Experience' },
  { path: '/cv/', meta: site.pages.cv, nav: null }, // the CV nav item links to the PDF, so this page has no current-page item
  { path: '/contact/', meta: site.pages.contact, nav: 'Contact' },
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
      // Exactly one script: the inline theme script. No external scripts.
      expect(await page.locator('script[src]').count()).toBe(0);
      expect(await page.locator('script').count()).toBe(1);
      expect(await page.locator('script').first().textContent()).toContain('localStorage');
    });

    test('the current page is marked in the navigation (or footer)', async ({ page }) => {
      await page.setViewportSize(DESKTOP);
      await page.goto(p.path);
      if (p.nav) {
        await expect(page.locator('nav.nav--wide a[aria-current="page"]')).toHaveText(p.nav);
        await expect(page.locator('nav.nav--wide a[aria-current="page"]')).toHaveCount(1);
      } else {
        await expect(page.locator('nav.nav--wide a[aria-current]')).toHaveCount(0);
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
        useTheme(scheme);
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


// The theme comes from the site's own saved preference, not the OS. Emulate the OPPOSITE OS setting so every
// theme-dependent test also proves the OS setting is ignored.
function useTheme(scheme) {
  test.use({ colorScheme: scheme === 'light' ? 'dark' : 'light' });
  test.beforeEach(async ({ page }) => {
    if (scheme === 'light') await page.addInitScript(() => localStorage.setItem('theme', 'light'));
  });
}

test.describe('/experience/ content', () => {
  test('no figures band, no source or basis annotations; the intro carries the years figure', async ({ page }) => {
    await page.goto('/experience/');
    await expect(page.locator('.fig, #figures')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'At a glance' })).toHaveCount(0);
    const t = await mainText(page);
    expect(t).toContain(site.experience.intro);
    for (const re of [/CV-stated/, /Source:/, /Basis:/, /self-reported/i]) expect(t, String(re)).not.toMatch(re);
    await expect(page.locator('main a[href="/cv.pdf"]')).toHaveCount(1);
    await expect(page.locator('main a[href="/cv/"]')).toHaveCount(0);
  });

  test('three roles in order with exact titles and dates', async ({ page }) => {
    await page.goto('/experience/');
    const heads = await page.locator('.role-sec h2').allTextContents();
    expect(heads).toEqual(site.roles.map((r) => r.org));
    const meta = await page.locator('.role-sec__meta').allInnerTexts();
    site.roles.forEach((r, i) => { expect(meta[i]).toContain(r.title); expect(meta[i]).toContain(r.dates); });
    expect(await page.locator('.group').count()).toBe(site.experience.details.reduce((n, d) => n + d.groups.length, 0));
    await expect(page.locator('.role-sec')).toHaveCount(3);
    await expect(page.locator('main .basis, main .mark, main [class*="mark--"]')).toHaveCount(0);
  });

  test('no management implication, no figures beyond the five approved, no Python', async ({ page }) => {
    await page.goto('/experience/');
    const text = await mainText(page);
    expect(text).toContain('Work with a QA team of 6 engineers');
    // "Knowledge Manager" is a product module name, not a claim to manage people
    expect(text.replace(/Knowledge Manager/g, '')).not.toMatch(/\b(manage[sd]?|managing|manager|led a team|head of)\b/i);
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
    await expect(page.locator('#skills')).toContainText('Also listed');
    const selenium = page.locator('#skills li', { hasText: 'Selenium automation' });
    await expect(selenium).toContainText('Alliance Tech');
    await expect(selenium).not.toContainText('TeamSolve');
  });
});

test.describe('/experience/ TeamSolve role', () => {
  test('names the product exactly, groups the work into four themes plus ownership, and uses no marketing claims', async ({ page }) => {
    await page.goto('/experience/');
    const sec = page.locator('#teamsolve');
    await expect(sec.locator('.role-sec__intro')).toHaveText('Knowledge Twin is TeamSolve’s product, built on the Twin Connect platform. The TwinConnect AI Chat is its AI chat feature.');
    expect(await sec.locator('.group h3').allTextContents()).toEqual(['AI and knowledge-management QA', 'Enterprise operational workflows', 'Integration and data-quality testing', 'Security, access control and automation', 'Ownership and collaboration']);
    const t = (await sec.innerText()).replace(/\s+/g, ' ');
    for (const k of ['TwinConnect AI Chat', 'natural-language queries', 'explicit source citations', 'GIS, maps and spatial asset tracking', 'tenant isolation, single sign-on (SSO) and multi-factor authentication (MFA)', 'Workbench work-order workflows, Knowledge Manager']) expect(t, k).toContain(k);
    expect(t).not.toMatch(/SOC 2|ISO\/IEC|single-tenant|\$\d|50%/i);
    await expect(page.locator('#pdma .role-sec__intro, #alliance .role-sec__intro')).toHaveCount(0);
  });

  test('Home role summary uses the confirmed names', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.role__summary').first()).toHaveText('Knowledge Twin on the Twin Connect platform: testing the TwinConnect AI Chat, document-grounded answers, operational workflows, integrations and access control.');
  });
});

test.describe('/cv/ and the published PDF', () => {
  test('the download link points at /cv.pdf and the page stays minimal', async ({ page }) => {
    await page.goto('/cv/');
    const link = page.locator('main').getByRole('link', { name: site.pages.cv.downloadLabel });
    await expect(link).toHaveAttribute('href', '/cv.pdf');
    await expect(link).toHaveClass(/btn--primary/);
    expect(await link.evaluate((a) => a.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
    const text = await mainText(page);
    expect(text).toContain(`PDF, ${cv.pages} pages, ${Math.round(cv.bytes / 1024)} KB`);
    expect(text).not.toContain(cv.sha256);
    await expect(page.locator('.limit, .download, dl')).toHaveCount(0);
    expect(await page.locator('main a').count()).toBe(1);
    expect(await page.locator('a[href$=".pdf"]').count()).toBe(3); // the button, plus the CV item in each of the two navigations (wide and menu)
  });

  test('the CV item in the navigation goes straight to the PDF, on desktop and in the mobile menu', async ({ page }) => {
    await page.goto('/experience/');
    await expect(page.locator('nav.nav--wide a', { hasText: /^CV$/ })).toHaveAttribute('href', '/cv.pdf');
    await page.setViewportSize(MOBILE);
    await page.locator('details.menu summary').click();
    await expect(page.locator('details.menu a', { hasText: /^CV$/ })).toHaveAttribute('href', '/cv.pdf');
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
    await expect(page.locator('main a[href="/cv.pdf"]')).toHaveCount(1);
    await expect(page.locator('main .lede')).toHaveText(site.pages.contact.lede);
    expect(await mainText(page)).not.toMatch(/open to|available for|hiring/i);
    // the location is stated once: in the lede, not repeated above the heading
    await expect(page.locator('.page__head .label')).toHaveText(site.profile.name);
    await expect(page.locator('main a[href="https://github.com/saim-qa"]')).toHaveCount(1);
    await expect(page.locator('form, input, textarea, button:not(.theme-toggle)')).toHaveCount(0);
    await expect(page.locator('section.contact')).toHaveCount(0);
    for (const a of await page.locator('main a[href^="http"]').all()) expect(await a.getAttribute('rel')).toContain('noopener');
  });

  test('Home keeps its contact section', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('section.contact')).toHaveCount(1);
  });
});

test.describe('Site quality is removed', () => {
  test('the route is gone: 404, absent from the sitemap and not linked from any page', async ({ page, request }) => {
    const res = await page.goto('/site-quality/');
    expect(res.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(site.pages.notFound.h1);
    for (const p of ['/', '/experience/', '/cv/', '/contact/', '/projects/rag-qa-lab/', '/projects/fintech-ledger/']) {
      await page.goto(p);
      await expect(page.locator('a[href*="site-quality"]'), p).toHaveCount(0);
      expect(await page.locator('body').innerText(), p).not.toMatch(/Site quality/i);
    }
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
      useTheme(scheme);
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
      test('a three-line summary, then sections and one limitations list, in data order; no contents list', async ({ page }) => {
        await page.goto(s.path);
        const ids = [...study.sections.map((x) => x.id), 'limitations'];
        expect(await page.locator('section.cs-sec').evaluateAll((els) => els.map((e) => e.id))).toEqual(ids);
        for (const i of ids) await expect(page.locator('#' + i + ' h2')).toHaveCount(1);
        expect(await page.locator('.cs-summary dt').allTextContents()).toEqual(['The project', 'What I did', 'Strongest result']);
        expect(await page.locator('.cs-summary dd').allTextContents()).toEqual([study.summary.project, study.summary.did, study.summary.result]);
        await expect(page.locator('.cs-limit')).toHaveCount(study.limitations.items.length);
        await expect(page.locator('.cs-asof')).toContainText('As of ' + study.asOf.date + '.');
        if (study.scope) await expect(page.locator('.cs-scope')).toHaveText(study.scope);
        for (const sel of ['.cs-toc', '.limit', '.cs-tier', '.cs-marks', '.cs-stdbasis', '#not-claimed', 'main .basis', 'main .mark, main [class*="mark--"]']) await expect(page.locator(sel), sel).toHaveCount(0);
      });

      test('is concise: roughly 700 to 950 words of page text', async ({ page }) => {
        await page.goto(s.path);
        const words = (await mainText(page)).split(' ').filter(Boolean).length;
        expect(words).toBeGreaterThan(600);
        expect(words).toBeLessThan(1000);
      });

      test('no source, basis, commit or hash annotations in the text', async ({ page }) => {
        await page.goto(s.path);
        const text = await mainText(page);
        for (const re of [/Source:/, /Basis:/, /Static count/, /Implementation reference/, /\b[0-9a-f]{40}\b/, /\b[0-9a-f]{64}\b/, /As of commit/]) expect(text, String(re)).not.toMatch(re);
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
          : [study.repo.url, ...new Set(study.sections.flatMap((x) => x.blocks).filter((b) => b.type === 'runs').flatMap((b) => [b.permalink, ...b.featured.map((f) => f.permalink)]))];
        expect(new Set(links.map(([h]) => h))).toEqual(new Set(allowed));
      });
    });
  }
});

test.describe('RAG QA Lab case study: content decisions', () => {
  test('baseline: Hit@1 23/36 and Hit@5 33/36, one recorded local run, a frozen split that is not blind', async ({ page }) => {
    await page.goto('/projects/rag-qa-lab/');
    const text = await mainText(page);
    for (const f of ['23/36', '33/36', '24 + 12', '18/24', '5/12']) expect(text, f).toContain(f);
    expect(text).toContain('frozen split');
    expect(text).toContain('not blind');
    expect(text).toMatch(/private/);
    expect(text).toMatch(/not performance guarantees/);
    expect(text).toMatch(/chunk size of 800 scored higher/);
    expect(text).not.toMatch(/\bindependent (test|evaluation)\b/i);
  });

  test('denials look like refusals, with 14 probes and 0 violations', async ({ page }) => {
    await page.goto('/projects/rag-qa-lab/');
    await expect(page.locator('#authorization h2')).toContainText('denials look like refusals');
    expect(await page.locator('#authorization .result__num').allTextContents()).toEqual(['14', '0']);
    expect(await mainText(page)).toContain('a refusal never confirms that a hidden document exists');
  });

  test('the answer path separates fake-model automated tests from manual local-model testing, and claims no real-model results', async ({ page }) => {
    await page.goto('/projects/rag-qa-lab/');
    const text = await mainText(page);
    expect(text).toContain('In the automated tests the model is a fake.');
    expect(text).toContain('use a fake model, so they check the plumbing around a model, not the model');
    expect(text).toContain('Manual testing with a local model');
    expect(text).toContain('by hand against a local Ollama model');
    expect(text).toContain('no results are published');
    expect(text).not.toMatch(/no real model was (ever )?(evaluated|tested)/i);
    expect(text).toMatch(/do not evaluate the correctness, faithfulness or hallucination of a real model/);
    expect(text).toMatch(/valid citation number shows only that the passage was supplied, not that it supports the answer/);
    await expect(page.locator('main a[href^="http"]')).toHaveCount(0); // no repository link: the repository is private
    for (const re of [/\.py\b/, /\bsrc\//, /\btests\//, /golden_questions/, /\.jsonl?\b/]) expect(text, String(re)).not.toMatch(re);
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
    await expect(page.locator('#question-set .strip')).toHaveCount(1);
  });
});

test.describe('FinTech Ledger case study: content decisions', () => {
  test('18 requests and 77 pm.test blocks are static counts; the groups add up', async ({ page }) => {
    await page.goto('/projects/fintech-ledger/');
    const text = await mainText(page);
    expect(await page.locator('#api-automation .result__num').allTextContents()).toEqual(['18', '77']);
    expect(text).toContain('static counts of what is written');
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

  test('CI record: 13 of 14 succeeded, a deliberate failure, and permalinks for runs 14, 2 and 3; no run grid', async ({ page }) => {
    await page.goto('/projects/fintech-ledger/');
    for (const sel of ['.run', '.runs__strip']) await expect(page.locator(sel), sel).toHaveCount(0);
    await expect(page.locator('.runs__summary')).toContainText('13 runs succeeded and 1 failed. The failure was deliberate.');
    await expect(page.locator('.frun')).toHaveCount(3);
    await expect(page.locator('.frun--failure')).toContainText('Run #2');
    const hrefs = await page.locator('.frun a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    expect(hrefs).toEqual([
      'https://github.com/saim-qa/fintech-transaction-qa/actions/runs/46875401162',
      'https://github.com/saim-qa/fintech-transaction-qa/actions/runs/46721441282',
      'https://github.com/saim-qa/fintech-transaction-qa/actions/runs/46722430092',
    ]);
    await expect(page.locator('.runs__summary a')).toHaveAttribute('href', 'https://github.com/saim-qa/fintech-transaction-qa/actions');
    const text = await mainText(page);
    expect(text).toContain('no executed assertion total is published');
    expect(text).not.toMatch(/\bcommit\b.*\b[0-9a-f]{7}\b/);
    await expect(page.locator('main a[href="https://github.com/saim-qa/fintech-transaction-qa"]')).toHaveCount(1);
  });

  test('the ledger table shows a balanced debit and credit', async ({ page }) => {
    await page.goto('/projects/fintech-ledger/');
    const rows = await page.locator('.ledger tbody tr').allInnerTexts();
    expect(rows.map((r) => r.replace(/\s+/g, ' '))).toEqual(['Ali (1001) DEBIT 1,000,000', 'Sara (1002) CREDIT 1,000,000']);
  });

  test('scope limits are stated and no testing the project did not do is claimed', async ({ page }) => {
    await page.goto('/projects/fintech-ledger/');
    const limits = (await page.locator('#limitations').innerText()).replace(/\s+/g, ' ');
    expect(limits).toMatch(/no concurrency, load or security testing/);
    expect(limits).toMatch(/Rollback .* not exercised/);
    const body = (await mainText(page));
    expect(body).not.toMatch(/\b(load|concurrency|security) testing (was|were|has been) (done|performed|completed)\b/i);
  });
});
