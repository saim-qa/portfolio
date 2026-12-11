import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { validateSite, BANNED_TEXT, collectStrings } from '../src/data/schema.mjs';
import { site } from '../src/data/site.mjs';
import { routes } from '../src/data/routes.mjs';

const clone = () => structuredClone(site);
const problemsOf = (data) => { try { validateSite(data); return []; } catch (e) { return e.message.split('\n - ').slice(1); } };
const has = (data, re) => problemsOf(data).some((p) => re.test(p));

test('the real site data is valid', () => {
  assert.deepEqual(problemsOf(clone()), []);
});

// ---- the annotation layer is gone and cannot creep back in ----
function keysOf(v, out = new Set()) {
  if (Array.isArray(v)) v.forEach((x) => keysOf(x, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { out.add(k); keysOf(x, out); }
  return out;
}
test('no source / basis / evidence-class fields remain anywhere in the site data', () => {
  const keys = keysOf(site);
  for (const k of ['source', 'basis', 'evidence', 'class', 'marks', 'tiers', 'notClaimed', 'checksReference']) assert.ok(!keys.has(k), `"${k}" must not be a field`);
});

test('unknown extra fields are rejected (strict schema), including re-adding evidence fields', () => {
  const d = clone(); d.projects[0].facts[0].verified = true;
  assert.ok(problemsOf(d).length > 0);
  const e = clone(); e.projects[0].facts[0].source = 'dataset.json';
  assert.ok(problemsOf(e).length > 0, 'a source field must be rejected');
  const f = clone(); f.roles[0].basis = 'Stated on the CV';
  assert.ok(problemsOf(f).length > 0, 'a basis field must be rejected');
});

test('the displayed text carries no source/basis annotation, commit hash, test id or file hash', () => {
  const text = collectStrings(site).map((s) => s.value).join('\n');
  assert.ok(!/\bSource:|\bBasis:|CV-stated|Static count|Implementation reference/.test(text));
  assert.ok(!/\b[0-9a-f]{40,64}\b/.test(text.replace(site.cv.sha256, '')), 'no long hash outside the pinned CV hash');
  // 7-character commit ids live only in the asOf / run-list data, never in prose
  const prose = collectStrings({ ...site, projects: undefined, caseStudies: undefined }).map((s) => s.value).join('\n');
  assert.ok(!/\b(b3af7d7|eb2a0c9|f1c9e5d)\b/.test(prose));
  const cases = collectStrings(site.caseStudies, [], '').filter((s) => !/\.(commit)$/.test(s.path) && !/asOf|runs\[|featured\[/.test(s.path)).map((s) => s.value).join('\n');
  assert.ok(!/\(A\d+b?\b|\(S-0\d|\bC26\b|\bX02\b/.test(cases), 'no test ids in case-study prose');
});

// ---- structure ----
test('a CI-run link must point at GitHub', () => {
  const runs = (d) => d.caseStudies.fintechLedger.sections.flatMap((s) => s.blocks).find((b) => b.type === 'runs');
  const a = clone(); runs(a).featured[0].permalink = 'https://example.com/run/1'; assert.ok(problemsOf(a).length > 0);
  const b = clone(); runs(b).permalink = 'http://github.com/saim-qa/x'; assert.ok(problemsOf(b).length > 0);
});

test('strip parts must add up to the declared total', () => {
  const d = clone(); d.projects[0].strips[0].parts[0].count += 1;
  assert.ok(has(d, /parts add up to 57, not 56/));
});

test('the headline question count must match the composition strip', () => {
  const d = clone(); d.projects[0].facts[0].value = '55';
  assert.ok(has(d, /does not match the composition strip/));
});

test('exactly two projects, RAG first as flagship, FinTech second as supporting', () => {
  const a = clone(); a.projects.pop(); assert.ok(problemsOf(a).length > 0);
  const b = clone(); b.projects.reverse(); assert.ok(has(b, /first project must be the RAG/));
  const c = clone(); c.projects.push(structuredClone(c.projects[1])); assert.ok(problemsOf(c).length > 0, 'a third project is rejected');
  const d = clone(); d.projects[0].tier = 'supporting'; assert.ok(problemsOf(d).length > 0);
});

test('home facts: each project names one of its own facts, the run fact matches the run list, career facts are approved Experience figures', () => {
  const a = clone(); a.projects[0].homeFactId = 'nope'; assert.ok(has(a, /is not one of the project's facts/));
  const b = clone(); b.projects[1].facts.find((x) => x.id === 'fin-runs').value = '14/14'; assert.ok(has(b, /must match the run list/));
  const c = clone(); c.profile.careerFactIds[0] = 'devices-x'; assert.ok(has(c, /not one of the approved Experience figures/));
  const d = clone(); d.profile.careerFactIds.pop(); assert.ok(problemsOf(d).length > 0);
  assert.deepEqual(site.profile.careerFactIds, ['years', 'rbac', 'users']);
});

test('the homepage intro stays short and the removed home sections are not in the data', () => {
  assert.ok(site.profile.intro.split(/\s+/).length <= 50, 'intro is at most 50 words');
  for (const k of ['capabilities', 'preview', 'qualityNote']) assert.equal(k in site, false, k);
  assert.equal('strip' in site.profile, false);
  for (const p of site.projects) assert.equal('limit' in p, false);
});

test('route references must exist in the registry', () => {
  const a = clone(); a.projects[0].routeId = 'nope'; assert.ok(has(a, /not in the route registry/));
  const c = clone(); c.routes.push({ ...c.routes[0] }); assert.ok(has(c, /duplicate route ids/));
});

test('contact: only the confirmed GitHub profile URL is accepted', () => {
  const a = clone(); a.contact.github = 'https://github.com/saim-qa/rag-qa-lab'; assert.ok(problemsOf(a).length > 0);
  const b = clone(); b.contact.linkedin = 'http://www.linkedin.com/in/x'; assert.ok(problemsOf(b).length > 0);
});

// ---- banned content ----
test('banned content anywhere in the data fails the build', () => {
  const cases = [
    ['an "unseen" held-out split', (d) => { d.projects[0].facts[1].label = 'unseen held-out questions'; }],
    ['the 817-test claim', (d) => { d.projects[0].description += ' 817 tests pass.'; }],
    ['Python as a skill', (d) => { d.profile.intro += ' I also use Python.'; }],
    ['a RAG repository link', (d) => { d.projects[0].description += ' See https://github.com/saim-qa/rag-qa-lab'; }],
    ['an excluded claim (99.8)', (d) => { d.roles[0].summary += ' Held integrity at 99.8% across 500K+ records.'; }],
    ['an excluded claim (15 Postman)', (d) => { d.projects[1].description += ' 15 Postman requests.'; }],
    ['open to opportunities', (d) => { d.profile.intro += ' Open to opportunities.'; }],
  ];
  for (const [label, mutate] of cases) {
    const d = clone(); mutate(d);
    assert.ok(problemsOf(d).some((p) => /contains|add up|Invalid/.test(p)), label);
  }
  assert.ok(BANNED_TEXT.length >= 6);
});

// ---- route registry vs pages ----
const pageFile = (href) => {
  const base = new URL(`../src/pages${href}`, import.meta.url);
  return existsSync(new URL('index.astro', base.href.endsWith('/') ? base : base.href + '/')) ||
    existsSync(new URL(base.href.replace(/\/$/, '') + '.astro'));
};
test('the built flag agrees with src/pages for every route (no stubs, no dead links)', () => {
  for (const r of routes) assert.equal(pageFile(r.href), r.built, `${r.id}: built=${r.built} but page exists=${pageFile(r.href)}`);
});

test('invariant: Experience, CV, Contact and both case studies are built; Site quality is gone', () => {
  assert.deepEqual(routes.filter((r) => r.built).map((r) => r.id).sort(), ['contact', 'cv', 'experience', 'fintech-ledger', 'rag-qa-lab']);
  assert.ok(!existsSync(new URL('../src/pages/site-quality.astro', import.meta.url)), 'the page file is deleted');
  assert.ok(!existsSync(new URL('../src/data/quality.mjs', import.meta.url)), 'the data file is deleted');
  assert.equal('quality' in site, false);
  assert.equal('siteQuality' in site.pages, false);
  assert.ok(!routes.some((r) => /quality/.test(r.id + r.href)));
});

test('the CV nav item goes straight to the PDF, and the PDF is not a route of its own', () => {
  const cvRoute = routes.find((r) => r.id === 'cv');
  assert.equal(cvRoute.href, '/cv/');
  assert.equal(cvRoute.navHref, '/cv.pdf');
  assert.equal(cvRoute.navHref, site.cv.path);
  assert.ok(routes.filter((r) => r.id !== 'cv').every((r) => r.navHref === undefined));
  assert.ok(!routes.some((r) => r.href.endsWith('.pdf')), 'smoke-live fetches every route href and expects one h1');
  const bad = clone(); bad.routes.find((r) => r.id === 'cv').navHref = 'https://example.com/x.pdf'; assert.ok(problemsOf(bad).length > 0);
});

test('Contact states where I am based, and nothing about availability', () => {
  assert.match(site.pages.contact.lede, /Lahore, Pakistan/);
  assert.ok(!/open to|available for|hiring|looking for/i.test(site.pages.contact.lede));
});

// ---- Experience and CV ----
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { cv } from '../src/data/cv.mjs';

test('Experience publishes exactly the five approved figures', () => {
  assert.deepEqual(site.experience.figures.map((f) => f.id).sort(), ['devices', 'rbac', 'team', 'users', 'years']);
  const extra = clone(); extra.experience.figures.push({ id: 'defects', value: '120+', label: 'x' });
  assert.ok(problemsOf(extra).length > 0, 'a sixth figure must fail');
  const swapped = clone(); swapped.experience.figures[2].id = 'coverage';
  assert.ok(has(swapped, /only the five approved figures/));
});

test('no number other than the five approved figures (and education years) appears in Experience text', () => {
  const allowed = new Set(['5+', '6', '15+', '12+', '10K+', '2020', '2023', '2015', '2019', '2021']);
  const strings = collect(site.experience).map((s) => s.value);
  const found = strings.flatMap((v) => v.match(/(?<![A-Za-z0-9])\d[\d,.]*(?:K\+|\+|%)?/g) ?? []);
  const unexpected = found.filter((t) => !allowed.has(t));
  assert.deepEqual(unexpected, []);
});
function collect(v, out = []) { if (typeof v === 'string') out.push({ value: v }); else if (Array.isArray(v)) v.forEach((x) => collect(x, out)); else if (v && typeof v === 'object') Object.values(v).forEach((x) => collect(x, out)); return out; }

test('Experience is not framed with self-reporting disclaimers', () => {
  const text = collect(site.experience).map((s) => s.value).join('\n');
  assert.ok(!/self-reported|independently|not verified|CV-stated/i.test(text));
});

test('training: only Neo4j GraphAcademy may be named as an issuer; the Testworthy title is exact', () => {
  const d = clone(); d.experience.training.courses[1].issuer = 'Cypress';
  assert.ok(has(d, /only Neo4j GraphAcademy/));
  const titles = site.experience.training.courses.map((c) => c.title);
  assert.ok(titles.includes('Test Case Management with Testworthy'));
  assert.deepEqual(site.experience.training.courses.filter((c) => c.issuer).map((c) => c.issuer), ['Neo4j GraphAcademy']);
});

test('experience details and skills must name real roles and cover each role once', () => {
  const a = clone(); a.experience.details[0].roleId = 'nope'; assert.ok(has(a, /unknown role/));
  const b = clone(); b.experience.skills.rows[0].roleIds = ['nope']; assert.ok(has(b, /unknown role/));
  const c = clone(); c.experience.details[1].roleId = 'teamsolve'; assert.ok(has(c, /exactly once/));
});

test('content rules still hold: no Python, no excluded claims, no "unseen", no open-to-opportunities', () => {
  const text = collect(site).map((s) => s.value).join('\n');
  for (const re of [/python/i, /99\.[78]/, /500\s?K\+/i, /unseen/i, /open to (work|opportunit)/i]) assert.ok(!re.test(text), String(re));
});

// ---- the published CV: the file in static/ is the pinned original ----
test('static/cv.pdf matches the pinned SHA-256 and size, and is the only document in static/', () => {
  const buf = readFileSync(new URL('../static/cv.pdf', import.meta.url));
  assert.equal(createHash('sha256').update(buf).digest('hex'), cv.sha256);
  assert.equal(cv.sha256, '9d61a19e457fb5ccb06961e4b35f6c5fae770bd2ec4bc52303eb65738b65f729');
  assert.equal(buf.length, cv.bytes);
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(new URL(e.name + '/', dir)) : [new URL(e.name, dir).pathname]));
  const docs = walk(new URL('../static/', import.meta.url)).filter((p) => /\.(pdf|docx?|png)$/i.test(p));
  assert.equal(docs.length, 1);
  assert.match(docs[0], /static\/cv\.pdf$/);
});

test('the CV data cannot drift: schema rejects a bad hash or a different path', () => {
  const a = clone(); a.cv.sha256 = 'abc'; assert.ok(has(a, /SHA-256/));
  const b = clone(); b.cv.path = '/other.pdf'; assert.ok(problemsOf(b).length > 0);
});

// ---- case studies ----
const rag = (d) => d.caseStudies.ragQaLab;
const fin = (d) => d.caseStudies.fintechLedger;
const blocks = (cs, type) => cs.sections.flatMap((s) => s.blocks).filter((b) => b.type === type);

test('case studies: each agrees with its Home project summary', () => {
  assert.equal(rag(site).asOf.commit, site.projects[0].asOf.commit);
  assert.equal(fin(site).asOf.commit, site.projects[1].asOf.commit);
});

test('case studies: the as-of commit and date must match the Home project summary', () => {
  const a = clone(); rag(a).asOf.commit = 'abcdef0'; assert.ok(has(a, /as-of commit and date must match/));
  const b = clone(); fin(b).asOf.date = '2026-12-03'; assert.ok(has(b, /as-of commit and date must match/));
});

test('case studies: RAG QA Lab may not show CI runs or link its private repository; FinTech Ledger must link its public one', () => {
  const a = clone(); rag(a).sections[0].blocks.push(structuredClone(blocks(fin(site), 'runs')[0]));
  assert.ok(has(a, /no public CI record and may not show CI runs/));
  const b = clone(); rag(b).repo = { url: 'https://github.com/saim-qa/fintech-transaction-qa', label: 'x' }; assert.ok(has(b, /not public and may not be linked/));
  const c = clone(); delete fin(c).repo; assert.ok(has(c, /links its public repository/));
  const d = clone(); fin(d).repo.url = 'https://github.com/saim-qa/rag-qa-lab'; assert.ok(problemsOf(d).length > 0);
});

test('case studies: CI runs must match the run list and its counts', () => {
  const runs = (d) => blocks(fin(d), 'runs')[0];
  const c = clone(); runs(c).featured[0].commit = 'abcdef0'; assert.ok(has(c, /featured run must match its entry/));
  const d = clone(); runs(d).runs[3].result = 'failure'; assert.ok(has(d, /run summary must state the counts/));
  const e = clone(); runs(e).runs[5].n = 99; assert.ok(has(e, /run numbers must be consecutive/));
});

test('case studies: FinTech request groups must add up to the headline static counts', () => {
  const g = (d) => blocks(fin(d), 'groups')[0];
  const a = clone(); g(a).items[0].pmTests += 1; assert.ok(has(a, /pm\.test counts add up to 78/));
  const b = clone(); g(b).items[0].requests -= 1; assert.ok(has(b, /request groups add up to 17/));
});

test('case studies: references to Home project facts and strips must exist; section ids are unique', () => {
  const a = clone(); blocks(rag(a), 'project-facts')[0].ids.push('nope'); assert.ok(has(a, /project fact "nope" does not exist/));
  const b = clone(); blocks(rag(b), 'strip')[0].ref = 'nope'; assert.ok(has(b, /strip "nope" does not exist/));
  const c = clone(); rag(c).sections[1].id = rag(c).sections[0].id; assert.ok(has(c, /duplicate section ids/));
  const d = clone(); rag(d).sections.length = 3; assert.ok(problemsOf(d).length > 0, 'a case study keeps at least four sections');
});

test('case studies: the content bans apply to them too (817, unseen, Python, a RAG repository link, CI results)', () => {
  const cases = [
    ['the 817-test claim', (d) => { rag(d).summary.project += ' 817 tests passed.'; }],
    ['unseen', (d) => { rag(d).sections[1].lead[1] += ' It is an unseen test set.'; }],
    ['Python', (d) => { rag(d).sections[0].lead[0] += ' Written in Python.'; }],
    ['a RAG repository link', (d) => { rag(d).sections[0].lead[0] += ' See https://github.com/saim-qa/rag-qa-lab'; }],
    ['a CI result claim', (d) => { fin(d).summary.result += ' The CI passed on every commit.'; }],
  ];
  for (const [label, mutate] of cases) { const d = clone(); mutate(d); assert.ok(problemsOf(d).some((p) => /contains/.test(p)), label); }
});

test('case studies: each states its limitations once and carries no run totals', () => {
  for (const cs of [rag(site), fin(site)]) {
    assert.ok(cs.limitations.items.length >= 3);
    assert.ok(!/\b(tests?|assertions?) (passed|passing)\b/i.test(JSON.stringify(cs)), 'no pass totals');
  }
});

test('RAG QA Lab does not say or imply that no real model was ever used', () => {
  const text = collectStrings(site).map((s) => s.value).join('\n');
  assert.ok(!/no real model was evaluated|no real-model evaluation|never (used|run|tested) (a )?real model/i.test(text));
});

test('case studies: a three-line summary is required, and each study stays short', () => {
  for (const cs of [rag(site), fin(site)]) {
    assert.deepEqual(Object.keys(cs.summary), ['project', 'did', 'result']);
    const words = JSON.stringify([cs.summary, cs.sections, cs.limitations]).split(/\s+/).length;
    assert.ok(words < 1200, cs.id + ' source text is ' + words + ' words');
  }
  const a = clone(); delete rag(a).summary.did; assert.ok(problemsOf(a).length > 0);
  const b = clone(); rag(b).lede = 'x'; assert.ok(problemsOf(b).length > 0, 'the old lede field is gone');
});

test('RAG QA Lab separates the fake-model automated tests from manual local-model testing, with no results claimed', () => {
  const text = collectStrings(rag(site)).map((s) => s.value).join('\n');
  assert.match(text, /automated answer-path tests use a fake model/i);
  assert.match(text, /by hand against a local Ollama model/);
  assert.match(text, /not recorded in the repository, so no results are published/);
  assert.ok(!/qwen|llama\d|\d+ of \d+ manual|manual(ly)? (tested|verified) \d+/i.test(text), 'no model name or manual results');
  assert.ok(!/github\.com\/saim-qa\/[^\s]*rag/i.test(text));
});

test('TeamSolve product names are exact: Knowledge Twin, Twin Connect and TwinConnect AI Chat', () => {
  const text = collect([site.experience, site.roles]).map((x) => x.value).join('\n');
  assert.match(text, /Knowledge Twin is TeamSolve’s product, built on the Twin Connect platform/);
  assert.match(text, /TwinConnect AI Chat/);
  assert.ok(!/Twin ?Connect AI Chat/.test(text.replace(/TwinConnect AI Chat/g, '')), 'the AI chat feature is always spelled TwinConnect AI Chat');
  assert.ok(!/Knowledge ?Twin/.test(text.replace(/Knowledge Twin/g, '')), 'Knowledge Twin is always two words');
  assert.ok(!/Twin ?Connect/.test(text.replace(/TwinConnect AI Chat/g, '').replace(/Twin Connect/g, '')), 'the platform is always Twin Connect (two words) outside the feature name');
});

test('the TeamSolve role is grouped into four themed groups plus ownership, with the confirmed areas present and no new figures', () => {
  const d = site.experience.details.find((x) => x.roleId === 'teamsolve');
  assert.deepEqual(d.groups.map((g) => g.heading), ['AI and knowledge-management QA', 'Enterprise operational workflows', 'Integration and data-quality testing', 'Security, access control and automation', 'Ownership and collaboration']);
  const text = d.groups.flatMap((g) => g.items).join('\n');
  for (const k of [/natural-language queries/, /dashboard observations and alerts/, /source citations/, /inspections, daily rounds and preventive-maintenance/, /GIS, maps and spatial asset tracking/, /sampling, laboratory and compliance/, /offline and mobile/, /audit logs, log books and activity history/, /Excel and PDF exports/, /scheduled reports/, /CMMS, SCADA, laboratory/, /tenant isolation, single sign-on \(SSO\) and multi-factor authentication \(MFA\)/, /15\+ roles/, /QA team of 6/]) assert.match(text, k);
  assert.ok(!/\bSOC 2\b|\bISO\b|27001|single-tenant|50%|\$/i.test(text), 'no marketing or security-certification claims are borrowed from the website');
  assert.ok(site.roles.find((r) => r.id === 'teamsolve').summary.startsWith('Knowledge Twin on the Twin Connect platform'));
});
