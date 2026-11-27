import { getLikes, getPost, toggleLike } from '@/lib/store';
import { getVisitorId } from '@/lib/auth';
import { SLUG_RE } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function GET(_req, { params }) {
  const { slug } = await params;
  if (!SLUG_RE.test(slug)) return Response.json({ error: 'bad slug' }, { status: 400 });
  const vid = await getVisitorId(false);
  const ids = await getLikes(slug);
  return Response.json({ count: ids.length, liked: vid ? ids.includes(vid) : false });
}

export async function POST(_req, { params }) {
  const { slug } = await params;
  if (!SLUG_RE.test(slug) || !(await getPost(slug))) return Response.json({ error: 'not found' }, { status: 404 });
  const vid = await getVisitorId(true);
  const result = await toggleLike(slug, vid);
  return Response.json(result);
}
