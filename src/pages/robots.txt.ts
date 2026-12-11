import type { APIRoute } from 'astro';

// Staging: crawlable robots.txt with NO Disallow and NO Sitemap, so crawlers can read the
// page-level noindex. Production: allow all and point at the sitemap.
export const GET: APIRoute = ({ site }) => {
  const lines = ['User-agent: *', 'Allow: /'];
  if (process.env.SITE_STAGE === 'production') {
    lines.push('', `Sitemap: ${new URL('sitemap-index.xml', site).href}`);
  }
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
