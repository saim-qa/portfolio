// Stage-specific SEO contract. Usage: node scripts/check-seo.mjs --stage staging|production --dir build/<stage>
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { walk, rel, read, arg, finish } from './lib.mjs';

const stage = arg('stage');
const root = arg('dir');
const failures = [];
const files = walk(root);
const pages = files.filter((f) => f.endsWith('.html'));
const names = files.map((f) => rel(root, f));

for (const page of pages) {
  const html = read(page);
  const n = rel(root, page);
  const robots = [...html.matchAll(/<meta\s+name="robots"\s+content="([^"]*)"/g)].map((m) => m[1]);
  const isNotFound = n === '404.html';
  // The 404 page is the one page that is noindex in production too, and it has no canonical address.
  if (isNotFound) {
    if (!robots.some((c) => /noindex/.test(c))) failures.push(`${n}: the 404 page must be noindex in every stage`);
    if (/<link rel="canonical"/.test(html)) failures.push(`${n}: the 404 page must not have a canonical address`);
  } else {
    if (stage === 'staging' && !robots.some((c) => /noindex/.test(c))) failures.push(`${n}: staging page lacks noindex`);
    if (stage === 'production' && robots.length) failures.push(`${n}: production page has robots meta "${robots}"`);
  }
  if (!/<html lang="en"/.test(html)) failures.push(`${n}: missing html lang`);
  if (!/<title>[^<]+<\/title>/.test(html)) failures.push(`${n}: missing title`);
  if (!/<meta name="description" content="[^"]+"/.test(html)) failures.push(`${n}: missing description`);
  const canon = html.match(/<link rel="canonical" href="([^"]+)"/);
  if (!isNotFound && (!canon || !canon[1].startsWith('https://saim-qa.github.io/'))) failures.push(`${n}: bad or missing canonical`);
}
const robotsPath = join(root, 'robots.txt');
if (!existsSync(robotsPath)) failures.push('robots.txt missing');
else {
  const r = read(robotsPath);
  if (/^\s*Disallow\s*:\s*\/\s*$/im.test(r)) failures.push('robots.txt contains "Disallow: /"');
  const hasSitemapLine = /^\s*Sitemap\s*:/im.test(r);
  if (stage === 'staging' && hasSitemapLine) failures.push('staging robots.txt has a Sitemap line');
  if (stage === 'production' && !hasSitemapLine) failures.push('production robots.txt lacks a Sitemap line');
}
const sitemaps = names.filter((n) => /^sitemap.*\.xml$/.test(n));
if (stage === 'staging' && sitemaps.length) failures.push(`staging has sitemap file(s): ${sitemaps}`);
if (stage === 'production' && !sitemaps.length) failures.push('production has no sitemap');
console.log(`stage=${stage} pages=${pages.length} sitemaps=[${sitemaps}]`);
finish(`seo (${stage})`, failures);
