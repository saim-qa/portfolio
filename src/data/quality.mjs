// Site-quality page content. It describes what the repository's checks DO and DO NOT do.
// No run results, counts or CI claims appear here: no run log has been saved here, and the page cites no run
// record. The GitHub Actions workflow and the live smoke check have run against staging, but the page states only that,
// never a result. To publish a result, add `ci` evidence with a permalink (the schema requires one).

export const quality = {
  intro: 'This site is checked by scripts that live in its own repository. This page says what each one asserts and, just as important, what it cannot tell you.',
  checksReference: {
    class: 'ref',
    source: 'The path shown on each card',
    basis: 'Each check is described from the file at that path in the repository. This page does not show a run of any of them.',
  },
  checks: [
    {
      id: 'schema', name: 'Typed content schema', path: 'src/data/schema.mjs',
      purpose: 'Every claim on the site carries an evidence class, a source and a basis, and the build fails if any is missing. It also rejects banned wording, links to routes missing from the route registry, a strip total that disagrees with its headline count, and Experience figures other than the five approved ones.',
      limit: 'It checks that evidence is present and well formed. It does not check that the evidence is true.',
    },
    {
      id: 'unit', name: 'Unit tests', path: 'scripts/*.test.mjs',
      purpose: 'Test the checking code itself with deliberately bad inputs: the privacy rules, confidential-name parsing, schema failures, the route registry, the deploy guard, the workflow file and the live-smoke logic.',
      limit: 'They test the scripts’ logic, not how a page looks or behaves.',
    },
    {
      id: 'seo', name: 'SEO check', path: 'scripts/check-seo.mjs',
      purpose: 'Every built page has a language, title and description. Normal pages have a canonical address; the 404 page deliberately has none. Staging pages are marked noindex with no sitemap; production has a sitemap and no noindex, except the 404 page, which is always noindex.',
      limit: 'It does not measure ranking. There are no social-preview tags or structured data yet, so none are checked.',
    },
    {
      id: 'links', name: 'Internal link check', path: 'scripts/check-links.mjs',
      purpose: 'Every internal link, anchor and asset reference in the built pages resolves to something that exists.',
      limit: 'Internal references only. Links to other sites are not checked.',
    },
    {
      id: 'budgets', name: 'Size budgets', path: 'scripts/check-budgets.mjs',
      purpose: 'No client-side JavaScript ships, and page, stylesheet and font sizes stay under fixed limits.',
      limit: 'File sizes only. It does not measure how fast a page feels on a real device or network.',
    },
    {
      id: 'privacy', name: 'Privacy and content integrity', path: 'scripts/check-privacy.mjs',
      purpose: 'Scans the built text for confidential employer names (the list is kept outside the repository), for claims this site excludes, and for stray phone numbers. Only one approved number is allowed, and only one approved PDF, identified by its SHA-256.',
      limit: 'It cannot read inside PDFs, so the published CV is checked only by its hash, not by its text. Whatever the CV says is outside this check.',
    },
    {
      id: 'browser', name: 'Browser tests', path: 'tests/',
      purpose: 'Playwright drives the built site. On Home it asserts the approved copy and that every claim carries an evidence mark, a source and a basis. On every page it checks the title, description, canonical rule and heading structure, no client JavaScript, no console errors, no third-party requests, keyboard focus rings, 44-pixel touch targets and reflow without sideways scrolling from 320 to 1280 pixels. The Experience, CV, Contact, Site quality and 404 pages also have checks on their own content, links and evidence lines.',
      limit: 'Run locally in Microsoft Edge only. Firefox and WebKit have not been run.',
    },
    {
      id: 'axe', name: 'Automated accessibility rules', path: 'tests/',
      purpose: 'axe-core is run on every page in light and dark themes, at desktop and phone widths. The phone menu is checked open with axe on Home only; on the other pages the menu’s contents are tested, but not with axe.',
      limit: 'Automated rules find only a subset of accessibility problems. A clean axe run does not establish conformance with any accessibility standard.',
    },
    {
      id: 'smoke', name: 'Live smoke check', path: 'scripts/smoke-live.mjs',
      purpose: 'After a deployment, fetches the live site and checks that it is the expected build, that every built page responds, that the CV PDF has the pinned hash, that unknown addresses return the 404 page, and that the search-engine rules match the stage.',
      limit: 'Run against the staging deployment only. It has not been run against production, because production has not been deployed.',
    },
  ],
  status: {
    class: 'limit',
    text: 'Implemented: every check below exists in the repository.\n\nRun locally: the schema, unit tests, SEO, link, size and privacy checks and the browser and accessibility tests have been run during development, on one Windows machine, with Microsoft Edge for the browser tests. No run log is saved, so this page publishes no pass counts or results.\n\nRun on GitHub: the GitHub Actions workflow has run, and the live smoke check has run against the staging deployment. This page cites no run records, so it publishes no results or counts and carries no status badge.\n\nNot yet run: the live smoke check against production. Only staging has been deployed; production has not.',
    source: '.github/workflows/site.yml and the files named below',
    basis: 'The page describes what exists in the repository. No run records are cited, so none are claimed.',
  },
  notYetDone: [
    'A keyboard-only walkthrough of every page.',
    'A screen-reader pass.',
    'Real phones (iOS Safari and Android Chrome).',
    '200% and 400% zoom checks, and reduced-motion checks by eye.',
    'Firefox and WebKit.',
    'Print preview and social-preview checks.',
  ],
  pathsNote: 'Repository paths are shown as text and are not linked from this page.',
};
