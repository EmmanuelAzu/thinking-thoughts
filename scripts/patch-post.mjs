// One-off content fix for "Does God Really Have No Use For Isaac?" — runs during the Vercel build.
// Safe to re-run: it only changes the post if the old text is still there, and it backs up first.
import { list, put } from '@vercel/blob';

const SLUG = 'does-god-really-have-no-use-for-isaac';
const PATH = `posts/${SLUG}.json`;

async function main() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return console.log('[patch] no blob token, skipping');

  const { blobs } = await list({ prefix: PATH });
  const blob = blobs.find((b) => b.pathname === PATH);
  if (!blob) return console.log('[patch] post not found, skipping');

  const original = await (await fetch(`${blob.url}?v=${Date.now()}`, { cache: 'no-store' })).text();
  const post = JSON.parse(original);
  const done = [];

  // 1) Remove the document's own title block (title / subtitle / author) repeated at the top of the body.
  const first = post.sections?.[0];
  const isHeaderLine = (t) =>
    /^does god really have no use for isaac\??$/i.test(t) ||
    /^finding god beyond generational traditions/i.test(t) ||
    /^emmanuel( a\.?| azubuike)?$/i.test(t);
  if (first && !first.heading && first.blocks.length && first.blocks.every((b) => b.type === 'paragraph' && isHeaderLine(b.text.trim()))) {
    post.sections.shift();
    done.push('removed duplicated title block');
  }

  // 2) Cite Ephesians 1:4 (the quoted verse) instead of the Ephesians 4:30 clause.
  const re = /chosen, and sealed [“"]unto the day of redemption[”"] \(Ephesians 4:30\):/;
  for (const s of post.sections || []) {
    for (const b of s.blocks || []) {
      if (typeof b.text === 'string' && re.test(b.text)) {
        b.text = b.text.replace(re, 'chosen:');
        done.push('replaced Ephesians 4:30 clause');
      }
    }
  }

  if (!done.length) return console.log('[patch] nothing to change (already patched)');

  const opts = { access: 'public', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60 };
  await put(`backups/${SLUG}-${Date.now()}.json`, original, opts);
  post.updatedAt = new Date().toISOString();
  await put(PATH, JSON.stringify(post), opts);
  console.log(`[patch] ${SLUG}: ${done.join('; ')} (backup saved)`);
}

main().catch((e) => console.log('[patch] failed, build continues:', e?.message || e));
