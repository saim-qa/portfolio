// Review screenshots: full-page, 1280/768/375 px, light and dark.
//   node scripts/screenshots.mjs --out <dir> [--stage staging]
// Serves build/<stage> with its own `astro preview` and always stops it afterwards.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { arg } from './lib.mjs';

const out = arg('out');
const stage = arg('stage', 'staging');
const port = Number(arg('port', '4433'));
if (!out) { console.error('usage: --out <dir>'); process.exit(2); }
mkdirSync(out, { recursive: true });

const server = spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', 'preview', '--host', '127.0.0.1', '--port', String(port)], {
  stdio: 'ignore', env: { ...process.env, SITE_STAGE: stage, OUT_DIR: `build/${stage}` },
});
const stop = () => { try { server.kill(); } catch {} };
process.on('exit', stop);
try {
  const base = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 40; i++) { try { if ((await fetch(base)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }
  const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'msedge' });
  const files = [];
  for (const scheme of ['light', 'dark']) {
    for (const [name, width, height] of [['1280', 1280, 900], ['768', 768, 1024], ['375', 375, 812]]) {
      const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, deviceScaleFactor: 1 });
      if (scheme === 'light') await ctx.addInitScript(() => localStorage.setItem('theme', 'light'));
      const page = await ctx.newPage();
      await page.goto(base);
      await page.evaluate(() => document.fonts.ready);
      const file = join(out, `home-${name}-${scheme}.png`);
      await page.screenshot({ path: file, fullPage: true });
      files.push(file);
      await ctx.close();
    }
  }
  await browser.close();
  console.log(files.join('\n'));
} finally { stop(); }
