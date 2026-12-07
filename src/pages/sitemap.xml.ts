import type { APIRoute } from 'astro';
import { TECH_APPS } from '../data/apps';

export const GET: APIRoute = ({ site, url }) => {
  const origin = site?.origin || url.origin || 'https://tech.meowlab.fun';
  const lastmod = new Date().toISOString().split('T')[0];

  const urls = [
    { loc: `${origin}/`, priority: '1.0' },
    { loc: `${origin}/privacy/`, priority: '0.5' },
    { loc: `${origin}/terms/`, priority: '0.5' },
    ...TECH_APPS.map((a) => ({ loc: `${origin}/app/${a.slug}/`, priority: '0.85' })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
