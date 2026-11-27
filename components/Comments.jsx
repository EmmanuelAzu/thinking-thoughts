'use client';
import { useEffect, useState } from 'react';

function ago(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function Comments({ slug }) {
  const [items, setItems] = useState(null);
  const [admin, setAdmin] = useState(false);
  const [name, setName] = useState('');
  const [body, setBody] = useState('');
  const [hp, setHp] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    try {
      setName(localStorage.getItem('tt_name') || '');
    } catch {}
    fetch(`/api/posts/${slug}/comments`)
      .then((r) => r.json())
      .then((d) => {
        setItems(d.comments || []);
        setAdmin(!!d.admin);
      })
      .catch(() => setItems([]));
  }, [slug]);

  async function submit(e) {
    e.preventDefault();
    setErr('');
    if (!body.trim()) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/posts/${slug}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, body, website: hp }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Could not post comment');
      setItems((xs) => [...(xs || []), d.comment]);
      setBody('');
      try {
        localStorage.setItem('tt_name', name);
      } catch {}
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id) {
    if (!window.confirm('Delete this comment?')) return;
    const r = await fetch(`/api/posts/${slug}/comments?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (r.ok) setItems((xs) => xs.filter((c) => c.id !== id));
  }

  return (
    <section className="comments" id="comments">
      <p className="mono label">
        &gt; comments <span className="mute">[{items ? items.length : '…'}]</span>
      </p>

      <p className="discuss">
        These are my own reflections, and interpretations may vary. Read it differently? Share your perspective below. Respectful
        discussion is welcome.
      </p>

      {items && items.length === 0 && <p className="mute mono small">no comments yet — be the first to respond.</p>}

      <ul className="comment-list">
        {(items || []).map((c) => (
          <li key={c.id} className="comment">
            <div className="mono meta">
              <span className="who">{c.name || 'anonymous'}</span>
              <span className="mute"> · {ago(c.createdAt)}</span>
              {admin && (
                <button type="button" className="link danger" onClick={() => remove(c.id)}>
                  [delete]
                </button>
              )}
            </div>
            <p>{c.body}</p>
          </li>
        ))}
      </ul>

      <form className="comment-form" onSubmit={submit}>
        <input
          className="input mono"
          placeholder="your name (optional)"
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
        />
        <textarea
          className="input"
          placeholder="Share a thought…"
          value={body}
          maxLength={2000}
          rows={4}
          required
          onChange={(e) => setBody(e.target.value)}
        />
        <input
          className="hp"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={hp}
          onChange={(e) => setHp(e.target.value)}
          placeholder="website"
        />
        <div className="row">
          <span className="mute mono small">{body.length}/2000</span>
          <button className="btn solid" disabled={busy || !body.trim()}>
            {busy ? 'posting…' : 'post comment ↵'}
          </button>
        </div>
        {err && <p className="err mono small">{err}</p>}
      </form>
    </section>
  );
}
