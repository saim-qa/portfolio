# Saim Abdul Qudoos — QA engineering portfolio

Static portfolio site for a Senior QA Engineer, built with [Astro](https://astro.build). No backend,
database, CMS or server-side rendering. The site is meant to be served from GitHub Pages at
`https://saim-qa.github.io/` (user site, so no `base` path).

> **Status:** an Astro static site. Home, Experience, CV, Contact, the 404 page and both
> case studies (RAG QA Lab and FinTech Ledger) are built. Production is served from `main` at
> `https://saim-qa.github.io/`. The UI-simplification work is on the `ui-simplification` branch and is not yet deployed.

## Requirements

- Node.js 22 or later (developed on 24).
- npm.
- For the browser tests: Microsoft Edge installed locally (Playwright drives the system Edge, so no
  browser download is needed). CI uses Playwright's Chromium instead.

```bash
npm ci        # or `npm install` when changing dependencies
```

## The `SITE_STAGE` setting

Every build, dev server and type check **must** know which stage it is for. `SITE_STAGE` is required
and is either `staging` or `production`. If it is unset or has any other value, `astro.config.mjs`
throws and the command fails, so a build can never silently pick a stage.

| | `staging` | `production` |
|---|---|---|
| `<meta name="robots" content="noindex">` on every page | yes | no |
| `robots.txt` | `Allow: /`, no `Disallow`, no `Sitemap` line | `Allow: /` plus a `Sitemap` line |
| Sitemap files | none | `sitemap-index.xml`, `sitemap-0.xml` |

Staging deliberately avoids `Disallow: /`, so crawlers can fetch pages and read the `noindex`.

Use the helper, which sets `SITE_STAGE` and a per-stage output folder (`build/<stage>/`):

```bash
node scripts/run-stage.mjs staging npx astro dev        # local development
node scripts/run-stage.mjs staging npx astro build      # -> build/staging/
node scripts/run-stage.mjs production npx astro build   # -> build/production/
node scripts/run-stage.mjs staging npx astro check      # type / template check
```

A bare `npx astro build` is expected to fail.

## Tests and checks

All of these run locally and in `.github/workflows/site.yml`.

```bash
# Unit tests: deploy guard, privacy rules, site-data schema,
# workflow invariants, live-smoke logic
npm run test:guard

# Static checks against a build (replace <stage> with staging or production)
node scripts/check-seo.mjs      --stage <stage> --dir build/<stage>
node scripts/check-links.mjs                    --dir build/<stage>
node scripts/check-budgets.mjs                  --dir build/<stage>
node scripts/check-privacy.mjs                   --dir build/<stage>

# Browser tests (Playwright + axe) against the staging build; build staging first
npx playwright test
```

- **SEO:** the stage-specific contract in the table above, plus `lang`, title, description and a
  canonical URL on every page.
- **Links:** every internal `href`/`src` and `#fragment` resolves inside the build; no `http:` URLs.
- **Budgets:** per-page HTML, total CSS, font sizes, zero external JavaScript files, and exactly one inline script per page (the theme script, 700 bytes at most).
- **Browser tests (`tests/home.spec.mjs`):** exact copy, one `h1`, landmarks, no annotation layer,
  unbuilt routes rendered as text, the mobile `<details>` menu (mouse
  and keyboard), skip link, focus order, visible focus rings and 44px targets, no external JavaScript (only the inline theme script),
  no console errors, no third-party requests, same-origin fonts, axe in light and dark at desktop and
  mobile (and with the menu open), reflow at 320, 375, 768 and 1280px, forced-colors, and `noindex`
  on staging.
  axe is an automated check. A clean axe run is not evidence of WCAG compliance, and manual
  keyboard and screen-reader checks are still required.

Review screenshots (full page, about 1280, 768 and 375px, light and dark) come from
`node scripts/screenshots.mjs --out <folder>` after a staging build. It starts its own preview
server and stops it afterwards. The theme is chosen by the site's own saved preference, not the OS, so
the script saves the light preference before it takes the light shots.

### Theme (dark by default, light on request)

Dark is the default for every first-time visitor, whatever their operating system prefers. A visitor can
switch to the light theme with the text toggle in the header ("Light" / "Dark"), and the choice is
remembered in `localStorage` across pages and visits. If storage is blocked the site stays usable and dark.

- **Palettes** live in `src/styles/tokens.css`: the dark values on `:root`, the light values on
  `:root[data-theme="light"]`. `color-scheme` follows the active theme. Components only use the variables.
- **The one inline script** is in `Base.astro`'s `<head>`. It applies a saved light choice before first paint
  (no flash), switches the theme when the toggle is clicked and saves the choice. It is an approved,
  narrow exception to the no-client-JavaScript rule: theme selection and persistence only. There is no external
  JavaScript file, no framework and no dependency, and `scripts/check-budgets.mjs` fails the build if a page has
  any other script, an external script, or a theme script over 700 bytes.
- **Without JavaScript** the page renders in dark and the inert toggle is hidden.
- **Tests:** `tests/theme.spec.mjs` covers the default, switching, persistence, blocked storage, keyboard and
  the header at 320 to 1280px; the axe suites run each theme by saving the preference, with the opposite OS
  setting emulated.

### Privacy and content-integrity check

`scripts/check-privacy.mjs` scans the built text files. It fails the run on:

- any phone number **except the one approved public number** (see below), local filesystem paths
  and `/reference/` strings,
- excluded legacy claims: `99.7`, `99.8`, `500K+`, `200+ test cases`, `95%`, `15 Postman`, and the
  word "unseen",
- placeholder leaks (`lorem ipsum`, `TODO`, `FIXME`),
- any `.pdf`, `.doc(x)` or `.png` in the build output **except the one approved CV**: it must be at the
  exact path `cv.pdf` and match the pinned SHA-256 in `src/data/cv.mjs`; a different hash, an extra
  PDF, or a build with no CV fails (see *The published CV* below). The CV is binary, so its text is not
  scanned; it is identified by hash only.

**The one permitted phone number.** The privacy rules allow exactly one phone number in the build:
the number on the approved CV, which is shown on the site on purpose. It is held in
`scripts/approved-contact.mjs` (last 10 digits) and must equal the number in `src/data/contact.mjs`,
which a unit test enforces. Only that number, with its standard prefixes (`0`, `92`, `+92`, `0092`),
is accepted. A different number, or the approved one with a digit added, still fails.

**No secret or external list is needed.** The check reads only the built files and the rules in `scripts/privacy-rules.mjs`. TeamSolve's public product names, Knowledge Twin and Twin Connect, are approved for public use and are not treated as confidential. (An earlier version scanned for a separate list of confidential employer names that was supplied through a `CONFIDENTIAL_NAMES` secret; that dependency has been removed.)

## Deployment model

`.github/workflows/site.yml` is the single workflow. It has no `workflow_dispatch`: GitHub only offers
manual dispatch for workflow files on the default branch, and this file lives on `astro-rebuild`
until cutover.

| Event | `PRODUCTION_DEPLOY_ENABLED` | Result |
|---|---|---|
| Pull request | any | CI only |
| Push to `astro-rebuild` | any | CI only |
| Push of tag `staging-<number>` on a commit reachable from `astro-rebuild` | unset, empty or exactly `false` | CI, then **staging** deploy |
| Same tag | exactly `true` | CI only: staging is denied once production is live |
| Staging tag that is not reachable, or is malformed | any | CI only (denied) |
| Push to `main` | exactly `true` | **Production** deploy (after cutover) |
| Push to `main` | unset, empty or `false` | CI only |
| Any `main` push or `staging-*` tag | any other value (`TRUE`, `1`, `yes`, `" true "`, ...) | CI only: **both denied** |
| Anything else | any | CI only |

`PRODUCTION_DEPLOY_ENABLED` is a repository variable. It is compared exactly: case-sensitive, no
trimming. An unrecognised value is treated as a misconfiguration and denies both staging and
production, so a typo can never enable either.

The decision is made by `scripts/plan-deploy.mjs`, which denies by default
(`scripts/plan-deploy.test.mjs`). The `plan` job feeds it the event, the ref, the variable and whether
the tagged commit is an ancestor of `origin/astro-rebuild`. To compute that it checks out full
history, fetches `astro-rebuild` explicitly, and runs `git merge-base --is-ancestor`. A shallow clone,
a missing branch or any other error fails the job, so nothing deploys. The `deploy` job repeats the
variable check in its `if` as a second layer (staging only while the variable is unset, empty or
`false`; production only when it is `true`). GitHub expression string comparison is
case-insensitive, so that layer is looser than the script; both must pass.

Jobs: `plan` -> `verify` (guard tests, both builds, SEO/links/budgets/privacy checks, Playwright) ->
`deploy` -> `smoke`. `verify` uploads the exact `build/<mode>` output it just checked as the Pages
artifact, so what is published is what was tested. `deploy` is the only job with `pages: write` and
`id-token: write`, uses the `github-pages` environment, and runs in a shared, non-cancelling
`pages-deploy` concurrency group. `smoke` polls the live URL for up to ten minutes until it shows
this commit (a `build-commit` meta tag), the right stage contract (staging: `noindex`, no sitemap,
no `Sitemap` line; production: no `noindex`, sitemap present) and the headline. It also checks every
built route (one `h1`, the stage's `noindex` state), that `/cv.pdf` has the pinned SHA-256, and that an
unknown address returns a real 404 with the custom page. The smoke job runs without `npm ci`, so
`smoke-live.mjs` imports only plain modules (`routes.mjs`, `cv.mjs`). Workflow expressions
reach shell scripts only through environment variables, never interpolated into a command, and the
`verify` and `smoke` checkouts do not persist the Git credential.

### The ancestry check is not an access-control boundary

The reachability check protects against **mistakes**, such as tagging the wrong commit. It does not
protect against someone who can push to this repository. A tag run uses the workflow file and scripts
from the **tagged commit**, so a commit with an edited workflow or guard, tagged `staging-<n>`, would
run its own version. Similarly, tagging an older reachable commit runs that commit's older workflow,
which lacks any later safeguard. Treat write access to the repository as the real security boundary:
use a passkey or 2FA, avoid collaborators, deploy keys and long-lived tokens, and optionally add a
repository ruleset that restricts creation, updates and deletion of `staging-*` tags.

### One-time GitHub configuration (manual; no file in this repo does this)

1. Settings -> Pages -> Source: *GitHub Actions*.
2. Settings -> Environments -> `github-pages` -> deployment branches and tags: allow only branch
   `main` and tag pattern `staging-*` (remove "all branches" and any other rule).
3. Leave the variable `PRODUCTION_DEPLOY_ENABLED` unset until production cutover.

### Production cutover (separate authorization)

Staging and production share one Pages site, so once production is live a staging deploy would
replace it with the `noindex` build. At cutover, do both of these:

1. In the `github-pages` environment, **remove `staging-*` from the allowed tags** so only `main`
   remains. This is the strongest control: GitHub enforces it regardless of what any tagged commit's
   workflow says.
2. Set the repository variable `PRODUCTION_DEPLOY_ENABLED` to exactly `true` (lowercase, no spaces).

**Do not enable production while a staging deployment is pending.** A staging run already waiting in
the `pages-deploy` queue was evaluated earlier and could still run after production, replacing it. Let
any staging run finish (or cancel it) first. Also note that GitHub keeps only one pending run per
concurrency group, so a pending production deploy can be superseded by a newer pending run.

To check the variable plumbing on GitHub before cutover without any production risk, set the variable
to a value that is neither `true` nor `false` (for example `maybe`) and push one staging tag: the
`plan` job should report that staging is denied. Then unset the variable again.

The repository has been renamed to `saim-qa.github.io` (done). Production cutover and Vercel
decommissioning are each a separate, explicit authorization.

## Site data, schema and content rules

All Home-page content lives in typed, validated data under `src/data/`, not in the templates:

| File | Contents |
|---|---|
| `site.mjs` | profile, profile (headline, short intro, the ids of the three career facts shown in the hero), projects (facts, dataset strips, and which one fact each Home card shows), roles |
| `routes.mjs` | the route registry |
| `contact.mjs` | the contact details approved for public display |
| `experience.mjs` | the Experience page: five figures, role responsibilities, skills by role, training, education |
| `pages.mjs` | titles, descriptions and headline copy for the inner pages |
| `cv.mjs` | the published CV's path, SHA-256, size and page count (plain module, no imports) |
| `schema.mjs` | the build-time schema and banned-content rules |

`site.mjs` is parsed through `schema.mjs` when it is imported, so **`astro build` fails** if any
rule is broken (`scripts/site-data.test.mjs` proves this with deliberately invalid fixtures):

- Facts, pointers, limitations and strip parts are plain typed values with no evidence metadata. Strip parts
  must add up to the declared total, and the headline count must match the strip.
- There are exactly two projects, RAG QA Lab (flagship) first and FinTech Ledger (supporting) second.
- The GitHub profile is fixed to `https://github.com/saim-qa`.
- Banned anywhere in the data: the word "unseen", the 817-test claim, Python outside a project stack,
  a link to the RAG repository (its release review is incomplete), the excluded legacy claims and an
  "open to opportunities" call to action.

**Home page.** Home is deliberately short: a hero (the fixed headline, a short intro, `Download CV` and `Contact` buttons, and three career facts read by id from the approved Experience figures), two project cards (a description and one stand-out fact each, read from the project's `facts` by `homeFactId`), and Experience in brief. Dataset strips, limitations and the full numbers live on the case-study pages. A project's `fin-runs` fact must agree with its run list, and career facts must be approved Experience figures; the schema enforces both.

- **Experience** has no figures band: the five approved figures (5+ years, a QA team of 6, 15+ RBAC roles, 12+ device/OS configurations, 10K+ dashboard users) live in the typed data, the Home hero reads three of them by id, and they appear in the role text. The schema still allows only those five, and a unit test fails if any other number appears in the Experience text. Each role keeps its role-specific bullets, and the skills table maps each skill to the roles where it was used. TeamSolve's public product names are used exactly: Knowledge Twin (the product), Twin Connect (the platform) and TwinConnect AI Chat (the AI chat feature). The TeamSolve bullets are grouped into AI and knowledge-management QA, enterprise operational workflows, integration and data-quality testing, security, access control and automation, and ownership; they describe what I tested, not the product's marketing claims. Only Neo4j GraphAcademy is named as a course issuer; the other courses are listed by exact title.
- **CV** (`/cv/`) is a minimal page: one sentence, a prominent `Download CV (PDF)` button and the file facts. The `CV` item in the navigation links straight to `/cv.pdf` through the route's optional `navHref`; the PDF is deliberately not a route of its own, because the live smoke check fetches every route and expects a page with one `h1`.
- **Contact** states where I am based (Lahore, PKT, UTC+5) and nothing about availability, lists email, phone, LinkedIn and GitHub once, and links the CV. It omits the dark contact band so the details are not repeated on the page that is about them.
- **Site quality** was removed: the page, its data file, its route and the footer link are gone, so `/site-quality/` returns the 404 page and is not in the sitemap.
- **404** is `noindex` in both stages, has no canonical address, and is excluded from the sitemap. The
  SEO check allows `noindex` on `404.html` only. GitHub Pages serves `404.html` for unknown paths.
- **Navigation** (`SiteHeader.astro`, `nav.spec.mjs`): the current page is marked with `aria-current`, shown as bold text plus a solid underline bar on desktop and a bold label plus a left bar in the mobile menu, so it never relies on colour. Desktop items are at least 44 x 44px (including the short "CV" item, which links to `/cv.pdf`). The mobile menu is a `<details>` with full-width links of at least 48px. There is deliberately no JavaScript, so the menu closes only through its own button, not on Escape or an outside tap.
- **404** omits the dark contact band (the footer bar stays).

**What the pages claim.** Pages carry no per-line source or basis annotations. The rules that matter are enforced in the schema and tests instead: only FinTech Ledger may show CI runs (three public GitHub Actions permalinks), the private RAG repository is never linked, request and test counts are described as counts of what is written (not executed totals), and the automated RAG tests are described as using a fake model.

**Case studies** (`/projects/rag-qa-lab/`, `/projects/fintech-ledger/`). Content lives in `src/data/case-studies/` (one file per study) and is validated by `caseStudySchema` in `schema.mjs`; there are no Astro content collections. Each page opens with a three-line `summary` (the project, what I did, the strongest result), then 5 to 6 short sections (target roughly 700 to 900 words), then one `Limitations` list: every important limitation is stated once, there. `src/layouts/CaseStudy.astro` draws a study and `CaseBlock.astro` draws each block type (claims, figures, strips, a note, the request-path `Pipeline.astro`, coverage, request groups, ledger table, CI run summary). Counts that also appear on Home are referenced by id, not retyped; FinTech request groups (counts only, no request names) must add up to the headline 18 and 77, and the 13/14 shown on Home must match the run list. The RAG QA Lab study may not show CI runs or link its private repository, and it separates the automated tests (a fake model) from manual testing against a local Ollama model, which is not recorded in the repository and so is described without results. The FinTech run list is kept as validated data, but the page shows a one-line summary and three run permalinks. Run permalinks for the FinTech repository are exempt from the phone-number scan (see `stripCiPermalinks` in `scripts/privacy-rules.mjs`).

## Static assets

`astro.config.mjs` sets **`publicDir: 'static'`**. Astro copies the contents of `static/` verbatim to
the root of the build. The conventional `public/` folder is ignored: anything placed there is not
served and not built. This is intentional. `public/` still holds legacy files, including an outdated
CV, that must not ship.

- Put site assets (favicon, licences, the published CV) in `static/`.
- Fonts are imported from `node_modules` through `src/styles/fonts.css` and emitted by the build.
- The privacy check refuses PDFs, Word documents and PNGs in the output, apart from the pinned CV
  described next.
- The private `reference/` folder is excluded from Git by `.gitignore` and is never published.

### The published CV

The CV served at `/cv.pdf` is the original CV, published **unchanged**: `static/cv.pdf` is a byte-for-byte
copy of the private original (`reference/Saim Resume - SQA 5 Years.pdf`). It is not a website edition. Its
title, metadata, employer product names and figures are the author's own and were accepted for
publication. The Experience page deliberately repeats only five of its figures.

- **Identity.** `src/data/cv.mjs` pins the SHA-256 and size. A unit test checks `static/cv.pdf` against
  it and that it is the only document in `static/`; the privacy check checks the built `cv.pdf`; the live
  smoke check compares the deployed file with the same hash. If the CV is ever replaced, update
  `static/cv.pdf` and `cv.mjs` together, deliberately.
- **Other files.** `public/` is never served (see above), so the old `public/cv.pdf` and the separate
  public-edition PDF cannot ship; neither is referenced anywhere in the site.
- **The old URL.** `/cv.pdf` is the same address the previous site used, so existing links keep working.

## Fonts and licences

Fonts are self-hosted (Latin subset) and licensed under the SIL Open Font License 1.1. The licence
texts are published with the site under `/licenses/` (source: `static/licenses/`).

- Newsreader — headings (variable weight)
- IBM Plex Sans — body text (400, 500, 600)
- IBM Plex Mono — labels and code (400, 500)

The font files come from the `@fontsource` npm packages and are loaded from the same origin, with no
requests to third-party font services.

## Project layout

```
astro.config.mjs        site URL, SITE_STAGE guard, publicDir, sitemap (production only)
src/layouts/Base.astro  document shell, skip link, landmarks, stage-aware meta
src/pages/              index, experience, cv, contact, projects/*, 404, robots.txt
src/layouts/CaseStudy.astro  shared case-study layout (data in src/data/case-studies/)
src/data/               site, routes, contact, experience, pages, cv data and the build-time schema
src/components/         Hero, ProjectPanel, Strip, ExperienceBrief, RouteLink, ...
src/styles/             fonts.css, tokens.css (light/dark palette), global.css
static/                 assets copied to the site root (favicon, licences, cv.pdf)
scripts/                run-stage, deploy guard, names parsing, privacy rules, live smoke, screenshots,
                        static checks, and their tests
tests/                  Playwright + axe tests
.github/workflows/      site.yml
```

Colours follow `prefers-color-scheme` (light and dark).
