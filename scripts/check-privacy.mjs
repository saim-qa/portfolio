// Content-integrity scan of built text files.
//  - The confidential-names list is NOT stored in the repo. It is ONE comma-separated line,
//    read from the CONFIDENTIAL_NAMES environment variable (in CI: a GitHub secret), or for
//    local runs from a file outside the repo via --names-file <path> (same one-line format).
//  - Fails closed: a missing list, or one with no usable entries, always fails. No bypass flag.
//  - No confidential term is ever printed; findings cite only the entry number.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { walk, rel, read, arg, finish } from './lib.mjs';
import { parseNames } from './names.mjs';
import { scanText, unexpectedBinaries } from './privacy-rules.mjs';
import { cv } from '../src/data/cv.mjs';

const root = arg('dir');
const namesFile = arg('names-file');
const failures = [];
let raw = process.env.CONFIDENTIAL_NAMES;
if (namesFile) raw = existsSync(namesFile) ? readFileSync(namesFile, 'utf8') : undefined;
const { names, error } = parseNames(raw);
if (error) failures.push(`${error}; set CONFIDENTIAL_NAMES or pass --names-file. Refusing to pass.`);
const textExt = /\.(html|css|js|mjs|xml|txt|json|svg|webmanifest)$/;
let scanned = 0;
for (const f of walk(root).filter((f) => textExt.test(f))) {
  const text = read(f);
  scanned++;
  const n = rel(root, f);
  for (const problem of scanText(text, names)) failures.push(`${n}: ${problem}`);
}
// Binary documents and images: only the approved CV, at its exact path, with its pinned SHA-256. The CV is
// binary, so its text is NOT scanned here; it is identified by hash only.
const binaries = walk(root).filter((f) => /\.(pdf|docx?|png)$/i.test(f)).map((f) => ({ path: rel(root, f), sha256: createHash('sha256').update(readFileSync(f)).digest('hex') }));
for (const problem of unexpectedBinaries(binaries, cv)) failures.push(problem);
console.log(`scanned ${scanned} text file(s); confidential terms checked: ${names.length}`);
finish('privacy/content-integrity', failures);
