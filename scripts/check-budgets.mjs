// Size budgets on the built output (bytes, uncompressed unless noted).
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { walk, rel, arg, finish } from './lib.mjs';

const root = arg('dir');
const B = { htmlPageGz: 20 * 1024, cssTotalGz: 20 * 1024, jsTotal: 0, fontsTotal: 180 * 1024, fontFile: 70 * 1024 };
const failures = [];
const files = walk(root);
const sum = (arr, f = (b) => b.length) => arr.reduce((a, p) => a + f(readFileSync(p)), 0);
const gz = (b) => gzipSync(b).length;
const html = files.filter((f) => f.endsWith('.html'));
const css = files.filter((f) => f.endsWith('.css'));
const js = files.filter((f) => /\.(m?js)$/.test(f));
const fonts = files.filter((f) => /\.woff2?$/.test(f));
for (const p of html) { const s = gz(readFileSync(p)); if (s > B.htmlPageGz) failures.push(`${rel(root, p)} ${s}B gz > ${B.htmlPageGz}`); }
const cssGz = sum(css, gz); if (cssGz > B.cssTotalGz) failures.push(`CSS ${cssGz}B gz > ${B.cssTotalGz}`);
const jsT = sum(js); if (jsT > B.jsTotal) failures.push(`client JS ${jsT}B > ${B.jsTotal} (M1 ships none)`);
const fT = sum(fonts); if (fT > B.fontsTotal) failures.push(`fonts ${fT}B > ${B.fontsTotal}`);
for (const p of fonts) { const s = readFileSync(p).length; if (s > B.fontFile) failures.push(`${rel(root, p)} ${s}B > ${B.fontFile}`); }
console.log(`html pages=${html.length} (max gz ${Math.max(0, ...html.map((p) => gz(readFileSync(p))))}B) css gz=${cssGz}B js=${jsT}B fonts=${fonts.length} files/${fT}B`);
finish('budgets', failures);
