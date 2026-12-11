// Content-integrity scan of built text files: phone numbers other than the one approved public number, local
// filesystem paths, excluded legacy claims, placeholder leaks, and any binary document or image other than the
// approved CV (identified by its pinned SHA-256). It needs no secret and no external list.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { walk, rel, read, arg, finish } from './lib.mjs';
import { scanText, unexpectedBinaries } from './privacy-rules.mjs';
import { cv } from '../src/data/cv.mjs';

const root = arg('dir');
const failures = [];
const textExt = /\.(html|css|js|mjs|xml|txt|json|svg|webmanifest)$/;
let scanned = 0;
for (const f of walk(root).filter((f) => textExt.test(f))) {
  const text = read(f);
  scanned++;
  const n = rel(root, f);
  for (const problem of scanText(text)) failures.push(`${n}: ${problem}`);
}
// Binary documents and images: only the approved CV, at its exact path, with its pinned SHA-256. The CV is
// binary, so its text is NOT scanned here; it is identified by hash only.
const binaries = walk(root).filter((f) => /\.(pdf|docx?|png)$/i.test(f)).map((f) => ({ path: rel(root, f), sha256: createHash('sha256').update(readFileSync(f)).digest('hex') }));
for (const problem of unexpectedBinaries(binaries, cv)) failures.push(problem);
console.log(`scanned ${scanned} text file(s)`);
finish('privacy/content-integrity', failures);
