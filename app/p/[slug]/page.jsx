import { notFound } from 'next/navigation';
import Link from 'next/link';
import PostBody, { ReadingChips } from '@/components/PostBody';
import LikeButton from '@/components/LikeButton';
import ShareBar from '@/components/ShareBar';
import Comments from '@/components/Comments';
import { getAllPosts, getPost } from '@/lib/store';
import { bibleVersion, fmtDate, SITE } from '@/lib/site';

export const revalidate = 60;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: 'Not found' };
  const description = post.subtitle || post.excerpt || SITE.tagline;
  return {
    title: post.title,
    description,
    alternates: { canonical: `/p/${slug}` },
    openGraph: {
      type: 'article',
      title: post.title,
      description,
      url: `/p/${slug}`,
      publishedTime: post.publishedAt,
      authors: [SITE.author],
      tags: post.tags,
    },
  };
}

export default async function PostPage({ params }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const all = await getAllPosts();
  const idx = all.findIndex((p) => p.slug === slug);
  const newer = idx > 0 ? all[idx - 1] : null;
  const older = idx >= 0 && idx < all.length - 1 ? all[idx + 1] : null;
  const v = bibleVersion();

  return (
    <article className="post">
      <header className="post-head">
        <div className="wrap narrow">
          <p className="mono path">
            <Link href="/">~</Link>/thoughts/<span className="hl">{slug}</span>
          </p>
          <h1 className="post-title">{post.title}</h1>
          {post.subtitle && <p className="post-sub">{post.subtitle}</p>}
          <p className="mono meta">
            {fmtDate(post.publishedAt)} · {post.readingMinutes} min read · by {SITE.author}
          </p>
          <ReadingChips scripture={post.scripture} version={v} />
        </div>
      </header>

      <div className="wrap narrow">
        <PostBody post={post} version={v} />

        {post.tags?.length > 0 && (
          <div className="tags mono end-tags">
            {post.tags.map((t) => (
              <span key={t}>#{t}</span>
            ))}
          </div>
        )}

        <div className="engage">
          <LikeButton slug={slug} />
          <ShareBar title={post.title} text={post.subtitle || post.excerpt} />
        </div>

        <Comments slug={slug} />

        {(newer || older) && (
          <nav className="pager mono">
            {older ? (
              <Link href={`/p/${older.slug}`}>
                <span className="mute">← older</span>
                <span>{older.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {newer ? (
              <Link href={`/p/${newer.slug}`} className="right">
                <span className="mute">newer →</span>
                <span>{newer.title}</span>
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </div>
    </article>
  );
}
