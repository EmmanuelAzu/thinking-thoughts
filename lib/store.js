// Storage on Vercel Blob. Layout:
//   posts/<slug>.json                    one file per post
//   likes/<slug>/<visitorId>.txt         one empty file per like (race-free counting)
//   comments/<slug>/<ts>-<rand>.json     one file per comment
// Reads are cached with Next's data cache and invalidated by tag on every write.
import { put, list, del } from '@vercel/blob';
import { unstable_cache, revalidateTag } from 'next/cache';

const hasBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;

async function listAll(prefix) {
  const blobs = [];
  let cursor;
  do {
    const r = await list({ prefix, cursor, limit: 1000 });
    blobs.push(...r.blobs);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return blobs;
}

async function readJson(blob) {
  const v = new Date(blob.uploadedAt).getTime();
  const res = await fetch(`${blob.url}?v=${v}`, { cache: 'no-store' });
  if (!res.ok) return null;
  try {
    return await res.json();
  } catch {
    return null;
  }
}

async function putJson(pathname, data) {
  return put(pathname, JSON.stringify(data), {
    access: 'public',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
  });
}

// ---------- posts ----------

const cachedPosts = unstable_cache(
  async () => {
    const blobs = await listAll('posts/');
    const posts = (await Promise.all(blobs.filter((b) => b.pathname.endsWith('.json')).map(readJson))).filter(Boolean);
    return posts.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
  },
  ['all-posts-v1'],
  { tags: ['posts'], revalidate: 3600 },
);

export async function getAllPosts() {
  if (!hasBlob()) return [];
  try {
    return await cachedPosts();
  } catch (e) {
    console.error('getAllPosts failed', e);
    return [];
  }
}

export async function getPost(slug) {
  const posts = await getAllPosts();
  return posts.find((p) => p.slug === slug) || null;
}

export async function savePost(post) {
  await putJson(`posts/${post.slug}.json`, post);
  revalidateTag('posts');
}

export async function deletePost(slug) {
  const blobs = [
    ...(await listAll(`posts/${slug}.json`)).filter((b) => b.pathname === `posts/${slug}.json`),
    ...(await listAll(`likes/${slug}/`)),
    ...(await listAll(`comments/${slug}/`)),
  ];
  if (blobs.length) await del(blobs.map((b) => b.url));
  revalidateTag('posts');
  revalidateTag(`likes:${slug}`);
  revalidateTag(`comments:${slug}`);
}

// ---------- likes ----------

export async function getLikes(slug) {
  if (!hasBlob()) return [];
  return unstable_cache(
    async () => (await listAll(`likes/${slug}/`)).map((b) => b.pathname.slice(`likes/${slug}/`.length).replace(/\.txt$/, '')),
    ['likes-v1', slug],
    { tags: [`likes:${slug}`], revalidate: 3600 },
  )();
}

export async function toggleLike(slug, vid) {
  const pathname = `likes/${slug}/${vid}.txt`;
  const existing = (await listAll(pathname)).find((b) => b.pathname === pathname);
  if (existing) await del(existing.url);
  else await put(pathname, '1', { access: 'public', contentType: 'text/plain', addRandomSuffix: false, allowOverwrite: true });
  revalidateTag(`likes:${slug}`);
  const ids = (await listAll(`likes/${slug}/`)).length;
  return { liked: !existing, count: ids };
}

// ---------- comments ----------

export async function getComments(slug) {
  if (!hasBlob()) return [];
  return unstable_cache(
    async () => {
      const blobs = await listAll(`comments/${slug}/`);
      const items = (await Promise.all(blobs.map(readJson))).filter(Boolean);
      return items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
    ['comments-v1', slug],
    { tags: [`comments:${slug}`], revalidate: 3600 },
  )();
}

export async function addComment(slug, comment) {
  await putJson(`comments/${slug}/${comment.id}.json`, comment);
  revalidateTag(`comments:${slug}`);
}

export async function deleteComment(slug, id) {
  const pathname = `comments/${slug}/${id}.json`;
  const found = (await listAll(pathname)).find((b) => b.pathname === pathname);
  if (found) await del(found.url);
  revalidateTag(`comments:${slug}`);
}
