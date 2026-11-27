import { getAllPosts } from '@/lib/store';
import { SITE, siteUrl } from '@/lib/site';

export const revalidate = 3600;

const esc = (s) =>
  String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function GET() {
  const posts = await getAllPosts();
  const base = siteUrl();
  const items = posts
    .map(
      (p) => `<item><title>${esc(p.title)}</title><link>${base}/p/${p.slug}</link><guid>${base}/p/${p.slug}</guid><pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate><description>${esc(p.subtitle || p.excerpt)}</description></item>`,
    )
    .join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(SITE.name)}</title><link>${base}</link><description>${esc(SITE.tagline)}</description>${items}</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
