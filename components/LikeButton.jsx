'use client';
import { useEffect, useState } from 'react';

export default function LikeButton({ slug }) {
  const [state, setState] = useState({ count: null, liked: false });
  const [busy, setBusy] = useState(false);
  const [pop, setPop] = useState(false);

  useEffect(() => {
    fetch(`/api/posts/${slug}/like`)
      .then((r) => r.json())
      .then((d) => setState({ count: d.count ?? 0, liked: !!d.liked }))
      .catch(() => setState({ count: 0, liked: false }));
  }, [slug]);

  async function toggle() {
    if (busy) return;
    setBusy(true);
    const prev = state;
    const next = { liked: !prev.liked, count: Math.max(0, (prev.count || 0) + (prev.liked ? -1 : 1)) };
    setState(next);
    if (next.liked) {
      setPop(true);
      setTimeout(() => setPop(false), 500);
    }
    try {
      const r = await fetch(`/api/posts/${slug}/like`, { method: 'POST' });
      if (!r.ok) throw new Error();
      const d = await r.json();
      setState({ count: d.count, liked: d.liked });
    } catch {
      setState(prev);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      className={`btn like ${state.liked ? 'on' : ''} ${pop ? 'pop' : ''}`}
      onClick={toggle}
      aria-pressed={state.liked}
      aria-label={state.liked ? 'Unlike this post' : 'Like this post'}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.2 5.2 3 1.6-1.8 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"
          fill={state.liked ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="2"
        />
      </svg>
      <span className="mono">{state.count === null ? '·' : state.count}</span>
      <span className="mono hide-sm">{state.liked ? 'liked' : 'like'}</span>
    </button>
  );
}
