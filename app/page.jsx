import Link from 'next/link';
import MatrixRain from '@/components/MatrixRain';
import Scramble from '@/components/Scramble';
import LogoMark from '@/components/LogoMark';
import { getAllPosts } from '@/lib/store';
import { fmtDate } from '@/lib/site';

export const revalidate = 60;

export default async function Home() {
  const posts = await getAllPosts();

  return (
    <>
      <section className="hero">
        <MatrixRain />
        <div className="hero-veil" />
        <div className="hero-inner">
          <LogoMark size={76} invert className="hero-logo" />
          <h1 className="hero-title">
            <Scramble text="Thinking Thoughts" />
          </h1>
          <p className="hero-by mono">by Emmanuel A.</p>
          <p className="hero-tag mono">
            <span className="mute">$</span> thoughts on ideas &amp; readings from the Bible<span className="cursor" />
          </p>
        </div>
        <a href="#thoughts" className="scroll mono" aria-label="Scroll to posts">
          ↓
        </a>
      </section>

      <section className="wrap intro">
        <p className="mono label">&gt; cat ./about.txt</p>
        <div className="intro-body">
          <p>
            <strong>Thinking Thoughts</strong> is where I collect my own ideas and interpretations of the Bible, and open them up for
            discussion.
          </p>
          <p>
            These are personal reflections, not final answers. Interpretations may vary, and that is part of the point. If you read a
            passage differently, say so in the comments. I am willing to engage, and to see it from your side.
          </p>
          <p className="intro-sig">Emmanuel A.</p>
        </div>
      </section>

      <section className="wrap index" id="thoughts">
        <p className="mono label">
          &gt; ls ./thoughts <span className="mute">— {posts.length} {posts.length === 1 ? 'entry' : 'entries'}</span>
        </p>

        {posts.length === 0 ? (
          <div className="empty">
            <p className="mono">
              <span className="mute">[ ]</span> nothing here yet. the first thought is still compiling<span className="cursor dark" />
            </p>
          </div>
        ) : (
          <ol className="post-list">
            {posts.map((p, i) => (
              <li key={p.slug}>
                <Link href={`/p/${p.slug}`} className="post-row">
                  <span className="mono idx">{String(posts.length - i).padStart(3, '0')}</span>
                  <div className="row-main">
                    <div className="mono meta">
                      {fmtDate(p.publishedAt)} · {p.readingMinutes} min
                      {p.scripture?.[0] ? ` · ${p.scripture[0].reference}` : ''}
                    </div>
                    <h2>{p.title}</h2>
                    {(p.subtitle || p.excerpt) && <p className="sub">{p.subtitle || p.excerpt}</p>}
                    {p.tags?.length > 0 && (
                      <div className="tags mono">
                        {p.tags.map((t) => (
                          <span key={t}>#{t}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="mono arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
