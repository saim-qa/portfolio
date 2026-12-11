import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

export function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}
export const rel = (root, p) => relative(root, p).replaceAll('\\', '/');
export const read = (p) => readFileSync(p, 'utf8');
export function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
}
export function finish(label, failures) {
  if (failures.length) {
    console.error(`FAIL ${label}: ${failures.length} problem(s)`);
    for (const f of failures) console.error('  - ' + f);
    process.exit(1);
  }
  console.log(`PASS ${label}`);
}
