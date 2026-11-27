import crypto from 'crypto';
import { cookies } from 'next/headers';
import { addComment, deleteComment, getComments, getPost } from '@/lib/store';
import { getVisitorId, isAdmin } from '@/lib/auth';
import { SLUG_RE } from '@/lib/site';

export const dynamic = 'force-dynamic';

const publicView = ({ id, name, body, createdAt }) => ({ id, name, body, createdAt });

export async function GET(_req, { params }) {
  const { slug } = await params;
  if (!SLUG_RE.test(slug)) return Response.json({ error: 'bad slug' }, { status: 400 });
  const comments = (await getComments(slug)).map(publicView);
  return Response.json({ comments, admin: await isAdmin() });
}

export async function POST(req, { params }) {
  const { slug } = await params;
  if (!SLUG_RE.test(slug) || !(await getPost(slug))) return Response.json({ error: 'Post not found' }, { status: 404 });

  let data;
  try {
    data = await req.json();
  } catch {
    return Response.json({ error: 'Bad request' }, { status: 400 });
  }
  if (data.website) return Response.json({ error: 'Rejected' }, { status: 400 }); // honeypot

  const name = String(data.name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const body = String(data.body || '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 2000);
  if (body.length < 2) return Response.json({ error: 'Comment is empty' }, { status: 400 });
  const links = (body.match(/https?:\/\//g) || []).length;
  if (links > 2) return Response.json({ error: 'Too many links in one comment' }, { status: 400 });

  // light rate limit: one comment every 20s per browser
  const jar = await cookies();
  const last = Number(jar.get('tt_lc')?.value || 0);
  if (Date.now() - last < 20000) return Response.json({ error: 'Slow down a little — try again in a few seconds.' }, { status: 429 });
  jar.set('tt_lc', String(Date.now()), { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 3600 });

  const vid = await getVisitorId(true);
  const comment = {
    id: `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
    name: name || 'anonymous',
    body,
    createdAt: new Date().toISOString(),
    vid,
  };
  await addComment(slug, comment);
  return Response.json({ comment: publicView(comment) });
}

export async function DELETE(req, { params }) {
  const { slug } = await params;
  if (!(await isAdmin())) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!SLUG_RE.test(slug) || !/^\d+-[a-f0-9]+$/.test(id)) return Response.json({ error: 'Bad request' }, { status: 400 });
  await deleteComment(slug, id);
  return Response.json({ ok: true });
}
