import { getAllPosts } from '@/lib/store';
import { siteUrl } from '@/lib/site';

export const revalidate = 3600;

export default async function sitemap() {
  const base = siteUrl();
  const posts = await getAllPosts();
  return [
    { url: base, lastModified: new Date() },
    ...posts.map((p) => ({ url: `${base}/p/${p.slug}`, lastModified: new Date(p.updatedAt || p.publishedAt) })),
  ];
}
