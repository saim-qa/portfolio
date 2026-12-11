import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { validateSite, BANNED_TEXT, EVIDENCE_CLASSES } from '../src/data/schema.mjs';
import { site } from '../src/data/site.mjs';
import { routes } from '../src/data/routes.mjs';

const clone = () => structuredClone(site);
const problemsOf = (data) => { try { validateSite(data); return []; } catch (e) { return e.message.split('\n - ').slice(1); } };
const has = (data, re) => problemsOf(data).some((p) => re.test(p));

test('the real site data is valid', () => {
  assert.deepEqual(problemsOf(clone()), []);
});

// ---- every claim must carry class, source and basis ----
test('a fact without source, class or basis fails the build', () => {
  for (const field of ['source', 'class', 'basis']) {
    const d = clone(); delete d.projects[0].facts[0][field];
    assert.ok(has(d, new RegExp(`projects\\.0\\.facts\\.0.*`)), `missing ${field} must be reported`);
  }
});

test('empty or whitespace-only source/basis fail', () => {
  const d = clone(); d.projects[0].facts[1].basis = '   ';
  assert.ok(has(d, /facts\.1\.basis/));
  const e = clone(); e.capabilities[0].pointers[0].source = '';
  assert.ok(has(e, /capabilities\.0\.pointers\.0\.source/));
});

test('an unknown evidence class fails', () => {
  const d = clone(); d.capabilities[1].pointers[1].class = 'verified';
  assert.ok(has(d, /capabilities\.1\.pointers\.1\.class/));
});

test('a pointer, role, strip or limitation missing evidence fails', () => {
  const a = clone(); delete a.capabilities[2].pointers[0].basis; assert.ok(has(a, /capabilities\.2\.pointers\.0/));
  const b = clone(); delete b.roles[0].source; assert.ok(has(b, /roles\.0/));
  const c = clone(); delete c.projects[0].strips[0].basis; assert.ok(has(c, /strips\.0/));
  const d = clone(); delete d.projects[1].limit.source; assert.ok(has(d, /limit/));
});

test('unknown extra fields are rejected (strict schema)', () => {
  const d = clone(); d.projects[0].facts[0].verified = true;
  assert.ok(problemsOf(d).length > 0);
});

test('a CI-record claim needs a permalink to a public GitHub run', () => {
  const d = clone(); d.projects[1].facts[0].class = 'ci';
  assert.ok(has(d, /permalink/));
  d.projects[1].facts[0].permalink = 'https://example.com/run/1';
  assert.ok(problemsOf(d).length > 0, 'non-GitHub permalink must fail');
  d.projects[1].facts[0].permalink = 'https://github.com/saim-qa/fintech-transaction-qa/actions/runs/1';
  assert.deepEqual(problemsOf(d), []);
});

test('a limitation must use the limit class', () => {
  const d = clone(); d.projects[0].limit.class = 'static';
  assert.ok(has(d, /limit\.class/));
});

// ---- structure ----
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

test('five capabilities, numbered in order; five evidence-key entries', () => {
  const a = clone(); a.capabilities[2].n = 7; assert.ok(has(a, /numbered 1\.\.5/));
  const b = clone(); b.capabilities.pop(); assert.ok(problemsOf(b).length > 0);
  const c = clone(); c.key.pop(); assert.ok(problemsOf(c).length > 0);
  // The Home key explains the five classes Home uses; "ref" appears only on the Site quality and CV pages.
  assert.deepEqual([...new Set(site.key.map((k) => k.class))].sort(), EVIDENCE_CLASSES.filter((c) => c !== "ref").sort());
});

test('route references must exist in the registry', () => {
  const a = clone(); a.projects[0].routeId = 'nope'; assert.ok(has(a, /not in the route registry/));
  const b = clone(); b.qualityNote.routeId = 'nope'; assert.ok(has(b, /quality-note route/));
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
    ['an excluded claim (15 Postman)', (d) => { d.capabilities[4].pointers[1].text = '15 Postman requests'; }],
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

test('M5 invariant: Experience, CV, Contact, Site quality and both case studies are built', () => {
  assert.deepEqual(routes.filter((r) => r.built).map((r) => r.id).sort(), ['contact', 'cv', 'experience', 'fintech-ledger', 'rag-qa-lab', 'site-quality']);
});

// ---- M4: Experience, CV, Site quality ----
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { cv } from '../src/data/cv.mjs';

test('Experience publishes exactly the five approved figures, all CV-stated', () => {
  assert.deepEqual(site.experience.figures.map((f) => f.id).sort(), ['devices', 'rbac', 'team', 'users', 'years']);
  assert.ok(site.experience.figures.every((f) => f.class === 'cv'));
  const extra = clone(); extra.experience.figures.push({ ...extra.experience.figures[0], id: 'defects', value: '120+', label: 'x' });
  assert.ok(problemsOf(extra).length > 0, 'a sixth figure must fail');
  const swapped = clone(); swapped.experience.figures[2].id = 'coverage';
  assert.ok(has(swapped, /only the five approved figures/));
  const wrongClass = clone(); wrongClass.experience.figures[0].class = 'static';
  assert.ok(has(wrongClass, /must use the "cv" class/));
});

test('no number other than the five approved figures (and education years) appears in Experience text', () => {
  const allowed = new Set(['5+', '6', '15+', '12+', '10K+', '2020', '2023', '2015', '2019', '2021']);
  const strings = collect(site.experience).map((s) => s.value);
  const found = strings.flatMap((v) => v.match(/(?<![A-Za-z0-9])\d[\d,.]*(?:K\+|\+|%)?/g) ?? []);
  const unexpected = found.filter((t) => !allowed.has(t));
  assert.deepEqual(unexpected, []);
});
function collect(v, out = []) { if (typeof v === 'string') out.push({ value: v }); else if (Array.isArray(v)) v.forEach((x) => collect(x, out)); else if (v && typeof v === 'object') Object.values(v).forEach((x) => collect(x, out)); return out; }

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

test('Experience evidence: every group, skills, training and education carry class, source and basis', () => {
  for (const d of site.experience.details) assert.ok(d.class && d.source && d.basis, d.roleId);
  const d = clone(); delete d.experience.details[0].basis; assert.ok(has(d, /experience\.details\.0\.basis/));
  const e = clone(); delete e.experience.training.source; assert.ok(has(e, /experience\.training\.source/));
});

test('Site quality: checks may only be described by a source reference; no run results or CI claims', () => {
  const d = clone(); d.quality.checksReference.class = 'observed'; assert.ok(has(d, /must use the "ref"/));
  const e = clone(); e.quality.status.text += ' The CI passed on every commit.'; assert.ok(has(e, /CI result claim/));
  const f = clone(); f.quality.intro += ' The site is WCAG 2.2 AA compliant.'; assert.ok(has(f, /accessibility-standard compliance claim/));
  const g = clone(); g.quality.intro += ' See the build passing badge.'; assert.ok(has(g, /CI result claim/));
  const h = clone(); h.quality.status.class = 'static'; assert.ok(has(h, /limitation must use the "limit" class/));
});

test('Site quality reference guard: only the "ref" class is accepted for the described checks', () => {
  const GUARD = /the described checks must use the "ref" \(source reference\) class/;
  // valid: the shipped data, and an explicitly rebuilt reference with the ref class, both pass with no problems
  assert.equal(site.quality.checksReference.class, 'ref');
  assert.deepEqual(problemsOf(clone()), []);
  const ok = clone(); ok.quality.checksReference = { class: 'ref', source: 'The path shown on each card', basis: 'Described from the files; no run is shown.' };
  assert.deepEqual(problemsOf(ok), []);
  // invalid: every other class that carries no extra requirement is rejected by the guard itself
  for (const cls of ['observed', 'static', 'cv', 'limit']) {
    const bad = clone(); bad.quality.checksReference.class = cls;
    const found = problemsOf(bad);
    assert.ok(found.some((p) => GUARD.test(p)), cls + ' must be rejected by the ref guard; got: ' + found.join(' | '));
  }
  // a missing reference is rejected too (the schema requires it)
  const missing = clone(); delete missing.quality.checksReference;
  assert.ok(has(missing, /quality\.checksReference/));
});

test('M4 content rules still hold: no Python, no excluded claims, no "unseen", no open-to-opportunities', () => {
  const text = collect(site).map((s) => s.value).join('\n');
  for (const re of [/python/i, /99\.[78]/, /500\s?K\+/i, /unseen/i, /open to (work|opportunit)/i]) assert.ok(!re.test(text), String(re));
});

// ---- the published CV: the file in static/ is the pinned original ----
test('static/cv.pdf matches the pinned SHA-256 and size, and is the only document in static/', () => {
  const buf = readFileSync(new URL('../static/cv.pdf', import.meta.url));
  assert.equal(createHash('sha256').update(buf).digest('hex'), cv.sha256);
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

// ---- case studies (M5) ----
const rag = (d) => d.caseStudies.ragQaLab;
const fin = (d) => d.caseStudies.fintechLedger;
const blocks = (cs, type) => cs.sections.flatMap((s) => s.blocks).filter((b) => b.type === type);

test('case studies: the shipped data is valid and each agrees with its Home project summary', () => {
  assert.deepEqual(problemsOf(clone()), []);
  assert.equal(rag(site).asOf.commit, site.projects[0].asOf.commit);
  assert.equal(fin(site).asOf.commit, site.projects[1].asOf.commit);
});

test('case studies: the as-of commit and date must match the Home project summary', () => {
  const a = clone(); rag(a).asOf.commit = 'abcdef0'; assert.ok(has(a, /as-of commit and date must match/));
  const b = clone(); fin(b).asOf.date = '2026-12-03'; assert.ok(has(b, /as-of commit and date must match/));
});

test('case studies: RAG QA Lab may not use CI evidence or link its private repository; FinTech Ledger must link its public one', () => {
  const a = clone(); rag(a).sections[0].blocks[0].items[0].evidence = { class: 'ci', source: 'x', basis: 'y', permalink: 'https://github.com/saim-qa/fintech-transaction-qa/actions/runs/1' };
  assert.ok(has(a, /no CI record and may not use the "ci" class/));
  const b = clone(); rag(b).repo = { url: 'https://github.com/saim-qa/fintech-transaction-qa', label: 'x' }; assert.ok(has(b, /not public and may not be linked/));
  const c = clone(); delete fin(c).repo; assert.ok(has(c, /links its public repository/));
  const d = clone(); fin(d).repo.url = 'https://github.com/saim-qa/rag-qa-lab'; assert.ok(problemsOf(d).length > 0);
});

test('case studies: every claim and figure needs evidence, its own or its group’s', () => {
  const a = clone(); const claims = blocks(rag(a), 'claims').find((b) => !b.shared); delete claims.items[0].evidence;
  assert.ok(has(a, /needs its own evidence or a shared evidence record/));
  const b = clone(); const figs = blocks(rag(b), 'figures')[0]; delete figs.shared; assert.ok(has(b, /figure needs its own evidence/));
  const c = clone(); delete blocks(rag(c), 'claims')[0].items[0].evidence.basis; assert.ok(problemsOf(c).length > 0);
  const d = clone(); rag(d).limitations.items[0].class = 'static'; assert.ok(has(d, /limitation must use the "limit" class/));
});

test('case studies: CI runs need the "ci" class and a permalink, and must match the run list and its counts', () => {
  const runs = (d) => blocks(fin(d), 'runs')[0];
  const a = clone(); delete runs(a).featured[0].evidence.permalink; assert.ok(has(a, /requires a permalink/));
  const b = clone(); runs(b).featured[0].evidence.class = 'static'; assert.ok(has(b, /needs the "ci" class and a permalink/));
  const c = clone(); runs(c).featured[0].commit = 'abcdef0'; assert.ok(has(c, /featured run must match its entry/));
  const d = clone(); runs(d).runs[3].result = 'failure'; assert.ok(has(d, /run summary must state the counts/));
  const e = clone(); runs(e).runs[5].n = 99; assert.ok(has(e, /run numbers must be consecutive/));
  const f = clone(); runs(f).featured[0].evidence.permalink = 'https://example.com/run/14'; assert.ok(problemsOf(f).length > 0);
});

test('case studies: FinTech request groups must add up to the headline static counts', () => {
  const g = (d) => blocks(fin(d), 'groups')[0];
  const a = clone(); g(a).items[0].pmTests += 1; assert.ok(has(a, /pm\.test counts add up to 78/));
  const b = clone(); g(b).items[0].requests.pop(); assert.ok(has(b, /request groups add up to 17/));
});

test('case studies: references to Home project facts and strips must exist; section ids are unique', () => {
  const a = clone(); blocks(rag(a), 'project-facts')[0].ids.push('nope'); assert.ok(has(a, /project fact "nope" does not exist/));
  const b = clone(); blocks(rag(b), 'strip')[0].ref = 'nope'; assert.ok(has(b, /strip "nope" does not exist/));
  const c = clone(); rag(c).sections[1].id = rag(c).sections[0].id; assert.ok(has(c, /duplicate section ids/));
  const d = clone(); rag(d).sections.length = 4; assert.ok(problemsOf(d).length > 0, 'a case study keeps at least five sections');
  const e = clone(); rag(e).notClaimed.items.length = 2; assert.ok(problemsOf(e).length > 0, 'a claims-not-made list cannot be shortened to a token gesture');
});

test('case studies: the content bans apply to them too (817, unseen, Python, a RAG repository link, CI results)', () => {
  const cases = [
    ['the 817-test claim', (d) => { rag(d).lede += ' 817 tests passed.'; }],
    ['unseen', (d) => { rag(d).sections[1].lead[1] += ' It is an unseen test set.'; }],
    ['Python', (d) => { rag(d).sections[0].lead[0] += ' Written in Python.'; }],
    ['a RAG repository link', (d) => { rag(d).sections[0].lead[0] += ' See https://github.com/saim-qa/rag-qa-lab'; }],
    ['a CI result claim', (d) => { fin(d).lede += ' The CI passed on every commit.'; }],
  ];
  for (const [label, mutate] of cases) { const d = clone(); mutate(d); assert.ok(problemsOf(d).some((p) => /contains/.test(p)), label); }
});

test('case studies: the claims-not-made and limitation sections exist and carry no run totals', () => {
  for (const cs of [rag(site), fin(site)]) {
    assert.ok(cs.limitations.items.length >= 5 && cs.notClaimed.items.length >= 5);
    const { notClaimed, ...claimsMade } = cs; // the claims-not-made list may name what it refuses to say
    assert.ok(!/\b(tests?|assertions?) (passed|passing)\b/i.test(JSON.stringify(claimsMade)), 'no pass totals');
  }
});
