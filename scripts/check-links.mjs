// Every internal href/src in built HTML must resolve to a file in the build; fragments must exist.
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { walk, rel, read, arg, finish } from './lib.mjs';

const root = arg('dir');
const failures = [];
const pages = walk(root).filter((f) => f.endsWith('.html'));
const idsOf = new Map();
const ids = (file) => {
  if (!idsOf.has(file)) idsOf.set(file, new Set([...read(file).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  return idsOf.get(file);
};
function resolveTarget(path) {
  const p = join(root, decodeURIComponent(path));
  for (const c of [p, join(p, 'index.html'), p + '.html']) {
    if (existsSync(c) && statSync(c).isFile()) return c;
  }
  return null;
}
let checked = 0;
for (const page of pages) {
  const html = read(page);
  for (const m of html.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    const url = m[1];
    if (/^(https?:|mailto:|tel:|data:)/.test(url)) {
      if (/^http:/.test(url)) failures.push(`${rel(root, page)}: insecure URL ${url}`);
      continue;
    }
    checked++;
    const [pathPart, frag] = url.split('#');
    const pagePath = '/' + rel(root, page).replace(/index\.html$/, '');
    const target = pathPart === '' ? page : resolveTarget(pathPart.startsWith('/') ? pathPart : join(pagePath, pathPart));
    if (!target) { failures.push(`${rel(root, page)}: broken link ${url}`); continue; }
    if (frag && target.endsWith('.html') && !ids(target).has(frag)) failures.push(`${rel(root, page)}: missing fragment ${url}`);
  }
}
console.log(`checked ${checked} internal references in ${pages.length} page(s)`);
finish('links', failures);
