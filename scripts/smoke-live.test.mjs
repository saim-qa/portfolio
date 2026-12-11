import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateSmoke, firstH1Text } from './smoke-live.mjs';

const SHA = 'abcdef1234567890abcdef1234567890abcdef12';
const page = ({ noindex = false, commit = SHA, h1 = true } = {}) =>
  `<html><head>${noindex ? '<meta name="robots" content="noindex">' : ''}` +
  `${commit ? `<meta name="build-commit" content="${commit}">` : ''}</head><body>` +
  `${h1 ? '<h1 id="h1">Senior QA Engineer testing <span class="nowrap">AI-powered</span> products.</h1>' : ''}</body></html>`;
const ok = (body) => ({ status: 200, body });
const stagingOk = { stage: 'staging', commit: SHA, home: ok(page({ noindex: true })), robots: ok('User-agent: *\nAllow: /\n'), sitemapIndexStatus: 404 };
const prodOk = { stage: 'production', commit: SHA, home: ok(page()), robots: ok('User-agent: *\nAllow: /\n\nSitemap: https://x/sitemap-index.xml\n'), sitemapIndexStatus: 200 };

test('healthy staging and production pass', () => {
  assert.deepEqual(evaluateSmoke(stagingOk), []);
  assert.deepEqual(evaluateSmoke(prodOk), []);
});

test('a stale deployment (other commit, or no build-commit) fails', () => {
  assert.match(evaluateSmoke({ ...stagingOk, home: ok(page({ noindex: true, commit: '1234567' })) }).join(), /does not match/);
  assert.match(evaluateSmoke({ ...stagingOk, home: ok(page({ noindex: true, commit: null })) }).join(), /no build-commit/);
});

test('a short build-commit is accepted when it is a prefix of the expected sha', () => {
  assert.deepEqual(evaluateSmoke({ ...stagingOk, home: ok(page({ noindex: true, commit: SHA.slice(0, 7) })) }), []);
});

test('staging: missing noindex, Disallow, Sitemap line or served sitemap each fail', () => {
  assert.match(evaluateSmoke({ ...stagingOk, home: ok(page()) }).join(), /lacks noindex/);
  assert.match(evaluateSmoke({ ...stagingOk, robots: ok('User-agent: *\nDisallow: /\n') }).join(), /Disallow/);
  assert.match(evaluateSmoke({ ...stagingOk, robots: ok('Allow: /\nSitemap: https://x/s.xml\n') }).join(), /Sitemap line/);
  assert.match(evaluateSmoke({ ...stagingOk, sitemapIndexStatus: 200 }).join(), /serves a sitemap/);
});

test('production: noindex present, Sitemap line missing or sitemap absent each fail', () => {
  assert.match(evaluateSmoke({ ...prodOk, home: ok(page({ noindex: true })) }).join(), /has noindex/);
  assert.match(evaluateSmoke({ ...prodOk, robots: ok('Allow: /\n') }).join(), /lacks a Sitemap line/);
  assert.match(evaluateSmoke({ ...prodOk, sitemapIndexStatus: 404 }).join(), /sitemap-index.xml status 404/);
});

test('unreachable or non-200 pages fail; an unknown stage fails; the headline is required', () => {
  assert.ok(evaluateSmoke({ ...stagingOk, home: null }).length > 0);
  assert.ok(evaluateSmoke({ ...stagingOk, home: { status: 404, body: '' } }).length > 0);
  assert.match(evaluateSmoke({ ...stagingOk, robots: null }).join(), /robots.txt status/);
  assert.match(evaluateSmoke({ ...stagingOk, stage: 'preview' }).join(), /unknown stage/);
  assert.match(evaluateSmoke({ ...stagingOk, home: ok(page({ noindex: true, h1: false })) }).join(), /headline/);
});

test('the headline is read from the first h1 with inline tags removed; a wrong headline still fails', () => {
  assert.equal(firstH1Text('<h1 id="h1">Senior QA Engineer testing <span class="nowrap">AI-powered</span> products.</h1>'), 'Senior QA Engineer testing AI-powered products.');
  assert.equal(firstH1Text('<h1>\n  Senior QA Engineer\n  testing  AI-powered products.\n</h1>'), 'Senior QA Engineer testing AI-powered products.');
  assert.equal(firstH1Text('<p>no heading</p>'), null);
  const withH1 = (h) => ok(page({ noindex: true }).replace(/<h1[^]*<\/h1>/, h));
  assert.deepEqual(evaluateSmoke({ ...stagingOk, home: withH1('<h1 id="h1">Senior QA Engineer testing <span class="nowrap">AI-powered</span> products.</h1>') }), []);
  for (const bad of ['<h1>Senior QA Engineer testing <span>AI-powered</span> products</h1>', '<h1>Senior QA Engineer testing <span>legacy</span> products.</h1>', '<h1>Another heading</h1>', '<h1></h1>'])
    assert.match(evaluateSmoke({ ...stagingOk, home: withH1(bad) }).join(), /headline missing/, bad);
  // only the first h1 counts
  assert.match(evaluateSmoke({ ...stagingOk, home: withH1('<h1>Wrong</h1><h1>Senior QA Engineer testing AI-powered products.</h1>') }).join(), /headline missing/);
});

// ---- M4: every built route, the pinned CV, and the 404 ----
const CVSHA = 'a'.repeat(64);
const inner = (path, { noindex = true, h1s = 1, status = 200 } = {}) => ({ path, status, body: `<html><head>${noindex ? '<meta name="robots" content="noindex">' : ''}</head><body>${'<h1>x</h1>'.repeat(h1s)}</body></html>` });
const nf = (over = {}) => ({ status: 404, body: '<html><head><meta name="robots" content="noindex"></head><body><h1>Page not found</h1></body></html>', ...over });
const m4 = { pages: [inner('/experience/'), inner('/cv/')], cvPdf: { status: 200, sha256: CVSHA }, notFound: nf(), expectedCvSha: CVSHA };

test('M4: healthy pages, pinned CV and 404 pass in both stages', () => {
  assert.deepEqual(evaluateSmoke({ ...stagingOk, ...m4 }), []);
  assert.deepEqual(evaluateSmoke({ ...prodOk, ...m4, pages: [inner('/experience/', { noindex: false }), inner('/cv/', { noindex: false })] }), []);
});

test('M4: a missing page, a wrong h1 count or the wrong noindex state fails', () => {
  assert.match(evaluateSmoke({ ...stagingOk, ...m4, pages: [inner('/cv/', { status: 404 })] }).join(), /\/cv\/ status 404/);
  assert.match(evaluateSmoke({ ...stagingOk, ...m4, pages: [inner('/cv/', { h1s: 2 })] }).join(), /2 h1/);
  assert.match(evaluateSmoke({ ...stagingOk, ...m4, pages: [inner('/cv/', { noindex: false })] }).join(), /lacks noindex/);
  assert.match(evaluateSmoke({ ...prodOk, ...m4, pages: [inner('/cv/', { noindex: true })] }).join(), /has noindex/);
});

test('M4: a different or missing live CV fails; an unpinned expectation fails closed', () => {
  assert.match(evaluateSmoke({ ...stagingOk, ...m4, cvPdf: { status: 200, sha256: 'b'.repeat(64) } }).join(), /pinned SHA-256/);
  assert.match(evaluateSmoke({ ...stagingOk, ...m4, cvPdf: { status: 404, sha256: CVSHA } }).join(), /cv.pdf status 404/);
  assert.match(evaluateSmoke({ ...stagingOk, ...m4, expectedCvSha: undefined }).join(), /pinned SHA-256/);
});

test('M4: an unknown address must return a real 404 with the custom page, and it must be noindex', () => {
  assert.match(evaluateSmoke({ ...stagingOk, ...m4, notFound: nf({ status: 200 }) }).join(), /expected 404/);
  assert.match(evaluateSmoke({ ...stagingOk, ...m4, notFound: nf({ body: '<h1>Not Found</h1>' }) }).join(), /not the custom 404/);
  assert.match(evaluateSmoke({ ...stagingOk, ...m4, notFound: nf({ body: '<h1>Page not found</h1>' }) }).join(), /lacks noindex/);
});
