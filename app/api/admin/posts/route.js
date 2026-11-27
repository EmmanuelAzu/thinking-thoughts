import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/auth';
import { deletePost, getAllPosts, savePost } from '@/lib/store';
import { normalize, slugify } from '@/lib/structure';
import { SLUG_RE } from '@/lib/site';

export const dynamic = 'force-dynamic';

const deny = () => Response.json({ error: 'Unauthorized' }, { status: 401 });

export async function GET() {
  if (!(await isAdmin())) return deny();
  return Response.json({ posts: await getAllPosts() });
}

export async function POST(req) {
  if (!(await isAdmin())) return deny();
  if (!process.env.BLOB_READ_WRITE_TOKEN) return Response.json({ error: 'Storage is not connected (BLOB_READ_WRITE_TOKEN missing).' }, { status: 500 });

  const { post: draft, slug: editing } = await req.json();
  const clean = normalize(draft || {});
  if (!clean.sections.length) return Response.json({ error: 'Post has no content' }, { status: 400 });

  const all = await getAllPosts();
  const now = new Date().toISOString();
  let slug;
  let publishedAt = now;

  if (editing && SLUG_RE.test(editing)) {
    slug = editing;
    publishedAt = all.find((p) => p.slug === editing)?.publishedAt || now;
  } else {
    const base = slugify(clean.title);
    const taken = new Set(all.map((p) => p.slug));
    slug = base;
    for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
  }

  const post = { ...clean, slug, publishedAt, updatedAt: now };
  await savePost(post);
  revalidatePath('/');
  revalidatePath(`/p/${slug}`);
  return Response.json({ ok: true, slug });
}

export async function DELETE(req) {
  if (!(await isAdmin())) return deny();
  const slug = new URL(req.url).searchParams.get('slug') || '';
  if (!SLUG_RE.test(slug)) return Response.json({ error: 'Bad slug' }, { status: 400 });
  await deletePost(slug);
  revalidatePath('/');
  revalidatePath(`/p/${slug}`);
  return Response.json({ ok: true });
}
