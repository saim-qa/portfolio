// Live smoke test for a deployed site. Polls until the deployed build (matched by commit) shows the
// expected stage contract, or the timeout elapses.
//   node scripts/smoke-live.mjs --url <base> --stage staging|production --commit <sha> [--timeout 600]
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { arg } from './lib.mjs';
import { routes } from '../src/data/routes.mjs';
import { cv } from '../src/data/cv.mjs';

const HEADLINE = 'Senior QA Engineer testing AI-powered products.';
// The text of the first <h1>, with inline tags (such as a <span> that stops a line break) removed and whitespace collapsed.
export const firstH1Text = (html) => {
  const m = /<h1[\s>][^]*?<\/h1>/i.exec(html);
  return m ? m[0].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim() : null;
};

// Pure: returns a list of problems (empty = pass). `r` holds what was fetched.
// Optional inputs (checked only when given): `pages` = every built route except Home, `cvPdf` = the live PDF's
// status and SHA-256, `notFound` = what an unknown address returns, `expectedCvSha` = the pinned CV hash.
export function evaluateSmoke({ stage, commit, home, robots, sitemapIndexStatus, pages, cvPdf, notFound, expectedCvSha }) {
  const problems = [];
  if (!home || home.status !== 200) return [`home page status ${home?.status ?? 'unreachable'}`];
  const html = home.body;
  const built = html.match(/<meta name="build-commit" content="([0-9a-f]{7,40})"/)?.[1];
  if (!built) problems.push('no build-commit meta (stale or foreign deployment)');
  else if (!commit || !(commit.startsWith(built) || built.startsWith(commit))) {
    problems.push(`live build-commit ${built.slice(0, 7)} does not match expected ${String(commit).slice(0, 7)}`);
  }
  if (firstH1Text(html) !== HEADLINE) problems.push('headline missing');
  const robotsMeta = /<meta name="robots" content="[^"]*noindex/.test(html);
  const robotsTxt = robots?.status === 200 ? robots.body : null;
  if (robotsTxt === null) problems.push(`robots.txt status ${robots?.status ?? 'unreachable'}`);
  if (/^\s*Disallow\s*:\s*\/\s*$/im.test(robotsTxt ?? '')) problems.push('robots.txt has "Disallow: /"');
  const sitemapLine = /^\s*Sitemap\s*:/im.test(robotsTxt ?? '');
  if (stage === 'staging') {
    if (!robotsMeta) problems.push('staging page lacks noindex');
    if (sitemapLine) problems.push('staging robots.txt has a Sitemap line');
    if (sitemapIndexStatus === 200) problems.push('staging serves a sitemap');
  } else if (stage === 'production') {
    if (robotsMeta) problems.push('production page has noindex');
    if (robotsTxt !== null && !sitemapLine) problems.push('production robots.txt lacks a Sitemap line');
    if (sitemapIndexStatus !== 200) problems.push(`production sitemap-index.xml status ${sitemapIndexStatus}`);
  } else problems.push(`unknown stage "${stage}"`);
  for (const p of pages ?? []) {
    if (!p || p.status !== 200) { problems.push(`${p?.path ?? 'page'} status ${p?.status ?? 'unreachable'}`); continue; }
    const h1s = (p.body.match(/<h1[\s>]/g) ?? []).length;
    if (h1s !== 1) problems.push(`${p.path} has ${h1s} h1 elements`);
    const noindex = /<meta name="robots" content="[^"]*noindex/.test(p.body);
    if (stage === 'staging' && !noindex) problems.push(`${p.path} lacks noindex (staging)`);
    if (stage === 'production' && noindex) problems.push(`${p.path} has noindex (production)`);
  }
  if (cvPdf !== undefined) {
    if (cvPdf?.status !== 200) problems.push(`cv.pdf status ${cvPdf?.status ?? 'unreachable'}`);
    else if (!expectedCvSha || cvPdf.sha256 !== expectedCvSha) problems.push('live cv.pdf does not match the pinned SHA-256');
  }
  if (notFound !== undefined) {
    if (notFound?.status !== 404) problems.push(`an unknown address returned ${notFound?.status ?? 'nothing'}, expected 404`);
    else {
      if (!/<h1[^>]*>Page not found<\/h1>/.test(notFound.body)) problems.push('the 404 response is not the custom 404 page');
      if (!/<meta name="robots" content="[^"]*noindex/.test(notFound.body)) problems.push('the 404 page lacks noindex');
    }
  }
  return problems;
}

async function get(url) {
  try {
    const res = await fetch(url, { redirect: 'follow', headers: { 'cache-control': 'no-cache' } });
    return { status: res.status, body: await res.text() };
  } catch {
    return null;
  }
}

async function getBinary(url) {
  try {
    const res = await fetch(url, { redirect: 'follow', headers: { 'cache-control': 'no-cache' } });
    return { status: res.status, sha256: createHash('sha256').update(Buffer.from(await res.arrayBuffer())).digest('hex') };
  } catch {
    return null;
  }
}

async function main() {
  const base = arg('url');
  const stage = arg('stage');
  const commit = arg('commit');
  const timeoutS = Number(arg('timeout', '600'));
  if (!base || !stage || !commit) { console.error('usage: --url --stage --commit [--timeout]'); process.exit(2); }
  const root = base.endsWith('/') ? base : base + '/';
  const deadline = Date.now() + timeoutS * 1000;
  let attempt = 0;
  let problems = ['not attempted'];
  while (Date.now() < deadline) {
    attempt++;
    const bust = `?smoke=${Date.now()}`;
    const builtPaths = routes.filter((r) => r.built).map((r) => r.href);
    const [home, robots, sm, pageResults, cvPdf, notFound] = await Promise.all([
      get(root + bust), get(root + 'robots.txt' + bust), get(root + 'sitemap-index.xml' + bust),
      Promise.all(builtPaths.map(async (p) => ({ path: p, ...(await get(root + p.slice(1) + bust)) }))),
      getBinary(root + cv.file + bust),
      get(root + '__smoke-no-such-page__/' + bust),
    ]);
    problems = evaluateSmoke({ stage, commit, home, robots, sitemapIndexStatus: sm?.status, pages: pageResults, cvPdf, notFound, expectedCvSha: cv.sha256 });
    if (problems.length === 0) { console.log(`PASS live smoke (${stage}) after ${attempt} attempt(s)`); return; }
    console.log(`attempt ${attempt}: ${problems.join('; ')}`);
    await new Promise((r) => setTimeout(r, 15000));
  }
  console.error(`FAIL live smoke (${stage}): ${problems.join('; ')}`);
  process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
