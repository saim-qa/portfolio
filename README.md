# Saim Abdul Qudoos — QA engineering portfolio

Static portfolio site for a Senior QA Engineer, built with [Astro](https://astro.build). No backend,
database, CMS or server-side rendering. The site is meant to be served from GitHub Pages at
`https://saim-qa.github.io/` (user site, so no `base` path).

> **Status:** this is the `astro-rebuild` branch. Home, Experience, CV, Contact, Site quality and the
> 404 page, and both case studies (RAG QA Lab and FinTech Ledger), are built with real, evidence-labelled content. The previous Next.js site lives on `main` and at the `legacy-next-vercel` tag, and is still what
> Vercel serves. A `noindex` staging build of this branch is live at `https://saim-qa.github.io/`; production has not been deployed.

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
# Unit tests: deploy guard, confidential-names parsing, privacy rules, site-data schema,
# workflow invariants, live-smoke logic
npm run test:guard

# Static checks against a build (replace <stage> with staging or production)
node scripts/check-seo.mjs      --stage <stage> --dir build/<stage>
node scripts/check-links.mjs                    --dir build/<stage>
node scripts/check-budgets.mjs                  --dir build/<stage>
CONFIDENTIAL_NAMES="..." node scripts/check-privacy.mjs --dir build/<stage>

# Browser tests (Playwright + axe) against the staging build; build staging first
npx playwright test
```

- **SEO:** the stage-specific contract in the table above, plus `lang`, title, description and a
  canonical URL on every page.
- **Links:** every internal `href`/`src` and `#fragment` resolves inside the build; no `http:` URLs.
- **Budgets:** per-page HTML, total CSS, font sizes, and zero client-side JavaScript (for now).
- **Browser tests (`tests/home.spec.mjs`):** exact copy, one `h1`, landmarks, evidence marks with
  source and basis on every claim, unbuilt routes rendered as text, the mobile `<details>` menu (mouse
  and keyboard), skip link, focus order, visible focus rings and 44px targets, no client JavaScript,
  no console errors, no third-party requests, same-origin fonts, axe in light and dark at desktop and
  mobile (and with the menu open), reflow at 320, 375, 768 and 1280px, forced-colors, and `noindex`
  on staging.
  axe is an automated check. A clean axe run is not evidence of WCAG compliance, and manual
  keyboard and screen-reader checks are still required.

Review screenshots (full page, about 1280, 768 and 375px, light and dark) come from
`node scripts/screenshots.mjs --out <folder>` after a staging build. It starts its own preview
server and stops it afterwards.

### Privacy and content-integrity check

`scripts/check-privacy.mjs` scans the built text files. It fails the run on:

- any term from a **confidential-names list** (confidential employer product and feature names),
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

**The confidential-names list is never stored in this repository.** It is one comma-separated line,
for example `Alpha, Beta Gamma, R/S`:

- Entries are trimmed, empty entries are ignored, and matching is literal and case-insensitive
  (so `/`, `.`, `+` and similar characters are not special). Terms therefore cannot contain a comma.
- A line break in the value is rejected; the list must be a single line.
- In CI it comes from the GitHub Actions secret `CONFIDENTIAL_NAMES`, exposed as an environment
  variable. Locally, set the `CONFIDENTIAL_NAMES` variable, or pass `--names-file <path>` pointing
  at a file **outside** the repository that holds the same one-line value.
- It **fails closed**: if the list is missing, or has no usable entries, the check fails. There is no
  bypass flag.
- It never prints a term. Findings cite only the file and the entry number.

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
3. Settings -> Secrets and variables -> Actions -> secret `CONFIDENTIAL_NAMES` (one comma-separated
   line; see *Privacy and content-integrity check*).
4. Leave the variable `PRODUCTION_DEPLOY_ENABLED` unset until production cutover.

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
| `site.mjs` | profile, hero `preview` framing text, capabilities, projects (facts, dataset strips, limitation), roles, quality note |
| `routes.mjs` | the route registry |
| `contact.mjs` | the contact details approved for public display |
| `experience.mjs` | the Experience page: five figures, role responsibilities, skills by role, training, education |
| `quality.mjs` | the Site quality page: what each check does and cannot show, and what has not been run |
| `pages.mjs` | titles, descriptions and headline copy for the inner pages |
| `cv.mjs` | the published CV's path, SHA-256, size and page count (plain module, no imports) |
| `schema.mjs` | the build-time schema and banned-content rules |

`site.mjs` is parsed through `schema.mjs` when it is imported, so **`astro build` fails** if any
rule is broken (`scripts/site-data.test.mjs` proves this with deliberately invalid fixtures):

- Every fact, capability pointer, role, dataset strip and limitation needs an evidence **class**
  (`observed`, `static`, `ci`, `cv`, `limit`), a **source** and a **basis**. Empty values fail.
- A `ci` (CI record) claim also needs a permalink to a public GitHub run, so it cannot be used
  until the run is captured.
- A limitation must use the `limit` class. Strip parts must add up to the declared total, and the
  headline count must match the strip.
- There are exactly two projects, RAG QA Lab (flagship) first and FinTech Ledger (supporting) second.
- The GitHub profile is fixed to `https://github.com/saim-qa`.
- Banned anywhere in the data: the word "unseen", the 817-test claim, Python outside a project stack,
  a link to the RAG repository (its release review is incomplete), the excluded legacy claims and an
  "open to opportunities" call to action.

**Hero evidence preview.** `src/components/HeroPreview.astro` renders the compact RAG QA Lab card beside
the H1. It replaces the earlier empty figure placeholder; it is not the architecture figure, which is
not built. Its framing text lives in the typed `preview` block in `site.mjs` (`label`, `notice`, `basis`,
`linkText`, validated as a strict object in `schema.mjs`). The figures themselves are not stored there:
the component reads the three headline numbers, their labels, evidence class and sources from the RAG
QA Lab project's `facts`, and the mini strip from its `dataset-composition` strip, so the hero cannot
drift from the panel below it. **These figures are dataset counts, not test-execution results**, and
the card says so on the page (the `notice` and `basis` lines). Do not add pass rates, run results or
architecture claims to it.

**Route registry.** Each destination has a `built` flag. While `built` is `false`, its label renders
as non-interactive text (with "not yet available" for screen readers); there are no stub pages. When
a page is added, flip the flag in the same change; `site-data.test.mjs` fails if the flag and
`src/pages` disagree, and `check-links.mjs` stays strict.

**Inner pages (M4).** `/experience/`, `/cv/`, `/contact/`, `/site-quality/` and `404.html` are built from the same
typed data (`experience.mjs`, `quality.mjs`, `pages.mjs`, `cv.mjs`, `contact.mjs`); the role list is shared with Home.
Rules the schema enforces:

- **Experience** publishes exactly five self-reported figures (5+ years, a QA team of 6, 15+ RBAC roles,
  12+ device/OS configurations, 10K+ dashboard users), all class `cv`. A sixth figure, or a change of
  class, fails the build, and a unit test fails if any other number appears in the Experience text.
  Employer product names are generalised. Only Neo4j GraphAcademy is named as a course issuer; the other
  courses are listed by exact title.
- **Site quality** only *describes* checks (class `static`). It states no counts, no run results and no
  CI claim, because no run log is saved and no run records are cited. The schema bans
  "CI passed/passing/badge" wording and any accessibility-standard compliance claim. Repository paths are
  plain text, not links. To publish a workflow result, add `ci` evidence with its permalink and relax the
  wording ban in the same change.
- **404** is `noindex` in both stages, has no canonical address, and is excluded from the sitemap. The
  SEO check allows `noindex` on `404.html` only. GitHub Pages serves `404.html` for unknown paths.
- **Contact** and **404** omit the dark contact band (the footer bar stays) so the details are not
  repeated on the page that is about them.

**Evidence labels on the page.** Counts of repository files are labelled *Static count*. *CI record*
needs a permalink and is used only on the FinTech Ledger case study, for three public GitHub Actions
runs. *Observed* is used only on the RAG QA Lab case study, for the one recorded local baseline run
(its run file is not public; its SHA-256 is shown). *Implementation reference* (◇) marks a claim read from
code, tests or documentation: neither a count nor a run. The mocked-model limitation for RAG QA Lab is
stated explicitly. Test-count totals (such as the 817-test run) are not used until a runner log is saved.

**Case studies** (`/projects/rag-qa-lab/`, `/projects/fintech-ledger/`). Content lives in
`src/data/case-studies/` (`common.mjs`, one file per study) and is validated by `caseStudySchema` in
`schema.mjs`; there are no Astro content collections. `src/layouts/CaseStudy.astro` draws a study,
`CaseBlock.astro` draws each block type (claims, figures, strips, request-path `Pipeline.astro`,
coverage, request groups, ledger example, CI run history). A group of claims may share one evidence
record, and each study has a required `scope` sentence (shown under the as-of line) saying what its
sources are, so identical metadata is stated once. Three standard bases (implementation reference, run
result, limitation) are listed once in the reading guide, and a line that uses one shows its source only;
any other basis is shown in full on the line. Counts that also appear on Home are referenced by id, not
retyped; the as-of commit must match the Home project summary; FinTech request groups must add up to
the headline 18 and 77. The RAG QA Lab study may not use `ci` evidence or link its private repository.
Run permalinks for the FinTech repository are exempt from the phone-number scan (only
`https://github.com/saim-qa/fintech-transaction-qa/actions/runs/<11-digit id>`; see `stripCiPermalinks` in `scripts/privacy-rules.mjs`).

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

## Evidence labels

Every figure on the site will carry one of five labels, so a reader can see how it is known. The
label name is always present as text, never conveyed by colour or glyph alone
(`src/components/EvidenceMark.astro`).

| Mark | Label | Meaning |
|---|---|---|
| ● | Observed | Seen in a run that can be pointed to |
| ◆ | Static count | Counted from the source files |
| ■ | CI record | Recorded by a public CI run |
| ○ | CV-stated | Stated on the CV; not independently shown here |
| ▲ | Limitation / not measured | Known gap, or not measured |
| ◇ | Implementation reference | Points to the file a described check or the published CV comes from; not a count and not a run (used on Site quality, CV and both case studies; not in the Home key) |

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
src/pages/              index, experience, cv, contact, site-quality, projects/*, 404, robots.txt
src/layouts/CaseStudy.astro  shared case-study layout (data in src/data/case-studies/)
src/data/               site, routes, contact, experience, quality, pages, cv data and the build-time schema
src/components/         Hero, HeroPreview, CapabilityIndex, ProjectPanel, Strip, ExperienceBrief, RouteLink, ...
src/styles/             fonts.css, tokens.css (light/dark palette), global.css
static/                 assets copied to the site root (favicon, licences, cv.pdf)
scripts/                run-stage, deploy guard, names parsing, privacy rules, live smoke, screenshots,
                        static checks, and their tests
tests/                  Playwright + axe tests
.github/workflows/      site.yml
```

Colours follow `prefers-color-scheme` (light and dark).
