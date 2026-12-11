import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const stage = process.env.SITE_STAGE;
if (stage !== 'staging' && stage !== 'production') {
  throw new Error(
    `SITE_STAGE must be "staging" or "production" (got ${stage === undefined ? 'unset' : JSON.stringify(stage)}). ` +
      'Use: node scripts/run-stage.mjs <stage> astro build',
  );
}

export default defineConfig({
  site: 'https://saim-qa.github.io',
  // Static assets live in static/, NOT public/: public/ still holds the legacy cv.pdf and the
  // unreviewed public-edition CV, which must not ship until the CV decision is made.
  publicDir: 'static',
  // User site: served from the domain root, so no `base`.
  outDir: process.env.OUT_DIR ?? `build/${stage}`,
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  // Staging gets no sitemap at all; production does.
  integrations: stage === 'production' ? [sitemap()] : [],
  devToolbar: { enabled: false },
});
