'use client';
import { useEffect, useRef, useState } from 'react';
import PostBody, { ReadingChips, Html } from '@/components/PostBody';
import './studio.css';

// Immutable deep set: setIn(obj, ['sections', 0, 'blocks', 2, 'text'], 'new')
function setIn(obj, path, value) {
  if (!path.length) return value;
  const [k, ...rest] = path;
  const copy = Array.isArray(obj) ? [...obj] : { ...obj };
  copy[k] = setIn(obj?.[k] ?? (typeof rest[0] === 'number' ? [] : {}), rest, value);
  return copy;
}

function escapeHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export default function Studio() {
  const [session, setSession] = useState(null);

  const refresh = () =>
    fetch('/api/admin/session')
      .then((r) => r.json())
      .then(setSession)
      .catch(() => setSession({ admin: false }));

  useEffect(() => {
    refresh();
  }, []);

  if (!session) return <section className="wrap studio mono">booting studio…</section>;
  if (!session.admin) return <Login configured={session.configured} onOk={refresh} />;
  return <Dashboard storage={session.storage} />;
}

function Login({ configured, onOk }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const r = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pw }),
    });
    setBusy(false);
    if (r.ok) onOk();
    else setErr('access denied.');
  }

  return (
    <section className="wrap narrow studio login">
      <p className="mono label">&gt; sudo studio</p>
      <h1 className="post-title">Writer’s studio</h1>
      {!configured && <p className="err mono small">ADMIN_PASSWORD is not set on the server.</p>}
      <form onSubmit={submit} className="row-form">
        <input
          type="password"
          className="input mono"
          placeholder="password"
          value={pw}
          autoFocus
          onChange={(e) => setPw(e.target.value)}
        />
        <button className="btn solid" disabled={busy}>
          {busy ? '…' : 'enter ↵'}
        </button>
      </form>
      {err && <p className="err mono small">{err}</p>}
    </section>
  );
}

function Dashboard({ storage }) {
  const [posts, setPosts] = useState([]);
  const [draft, setDraft] = useState(null);
  const [editing, setEditing] = useState(null);
  const [log, setLog] = useState([]);
  const [busy, setBusy] = useState(false);
  const [useAi, setUseAi] = useState(true);
  const [pasted, setPasted] = useState('');
  const [drag, setDrag] = useState(false);
  const [json, setJson] = useState('');
  const [published, setPublished] = useState(null);
  const fileRef = useRef(null);

  const say = (line) => setLog((l) => [...l, line]);

  const loadPosts = () =>
    fetch('/api/admin/posts')
      .then((r) => r.json())
      .then((d) => setPosts(d.posts || []));

  useEffect(() => {
    loadPosts();
  }, []);

  useEffect(() => {
    if (draft) setJson(JSON.stringify(draft, null, 2));
  }, [draft]);

  async function structure(file) {
    setBusy(true);
    setPublished(null);
    setLog([]);
    setEditing(null);
    say(file ? `> reading ${file.name} (${Math.ceil(file.size / 1024)} KB)` : '> reading pasted text');
    say(useAi ? '> recalibrating structure with AI… (up to a minute)' : '> structuring (basic mode)…');
    const fd = new FormData();
    if (file) fd.append('file', file);
    else fd.append('text', pasted);
    fd.append('ai', useAi ? 'on' : 'off');
    try {
      const r = await fetch('/api/admin/parse', { method: 'POST', body: fd });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'failed');
      if (d.aiError) say(`! AI unavailable (${d.aiError}) — used basic structuring instead`);
      say(`✓ structured by ${d.engine === 'ai' ? 'AI' : 'basic parser'}: ${d.post.sections.length} sections, ${d.post.scripture.length} scripture refs, ~${d.post.readingMinutes} min read`);
      say('> review the preview below, tweak, then publish.');
      setDraft(d.post);
    } catch (e) {
      say(`✗ ${e.message}`);
    } finally {
      setBusy(false);
    }
  }

  function onFiles(files) {
    const f = files?.[0];
    if (f) structure(f);
  }

  function set(field, value) {
    setDraft((d) => ({ ...d, [field]: value }));
  }

  function applyJson() {
    try {
      setDraft(JSON.parse(json));
      say('✓ JSON applied');
    } catch (e) {
      say(`✗ invalid JSON: ${e.message}`);
    }
  }

  async function publish() {
    setBusy(true);
    say(editing ? `> updating ${editing}…` : '> publishing…');
    try {
      const r = await fetch('/api/admin/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ post: draft, slug: editing }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'failed');
      say(`✓ live at /p/${d.slug}`);
      setPublished(d.slug);
      setDraft(null);
      setEditing(null);
      setPasted('');
      loadPosts();
    } catch (e) {
      say(`✗ ${e.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function remove(slug) {
    if (!window.confirm(`Delete "${slug}" with all its likes and comments? This cannot be undone.`)) return;
    const r = await fetch(`/api/admin/posts?slug=${encodeURIComponent(slug)}`, { method: 'DELETE' });
    if (r.ok) {
      say(`✓ deleted ${slug}`);
      loadPosts();
    }
  }

  function edit(p) {
    const { slug, publishedAt, updatedAt, ...rest } = p;
    setEditing(slug);
    setDraft(rest);
    setPublished(null);
    setLog([`> editing ${slug}`]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    window.location.reload();
  }

  return (
    <section className="wrap studio">
      <div className="studio-head">
        <div>
          <p className="mono label">&gt; studio</p>
          <h1 className="post-title">New thought</h1>
        </div>
        <button className="link mono" onClick={logout}>
          [logout]
        </button>
      </div>
      {!storage && <p className="err mono small">Storage is not connected — publishing will fail until BLOB_READ_WRITE_TOKEN is set.</p>}

      {!draft && (
        <>
          <div
            className={`drop ${drag ? 'over' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              onFiles(e.dataTransfer.files);
            }}
            onClick={() => fileRef.current?.click()}
          >
            <p className="mono">
              <strong>drop your reading here</strong>
            </p>
            <p className="mono mute small">.docx · .md · .txt — or click to choose</p>
            <input
              ref={fileRef}
              type="file"
              accept=".docx,.md,.txt,.markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown"
              hidden
              onChange={(e) => onFiles(e.target.files)}
            />
          </div>

          <details className="paste">
            <summary className="mono">…or paste text</summary>
            <textarea className="input" rows={10} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="Paste your writing…" />
            <button className="btn" disabled={busy || !pasted.trim()} onClick={() => structure(null)}>
              structure it
            </button>
          </details>

          <label className="mono small toggle">
            <input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} /> recalibrate with AI (headings, verse blocks,
            pull-quote, reflection questions). Off = keep the document’s own structure.
          </label>
        </>
      )}

      {log.length > 0 && (
        <pre className="term">
          {log.join('\n')}
          {busy && <span className="cursor" />}
        </pre>
      )}
      {published && (
        <p className="mono">
          <a className="link" href={`/p/${published}`} target="_blank" rel="noreferrer">
            [open the post ↗]
          </a>
        </p>
      )}

      {draft && (
        <div className="editor">
          <div className="fields">
            <label className="mono small">title</label>
            <input className="input" value={draft.title} onChange={(e) => set('title', e.target.value)} />
            <label className="mono small">subtitle</label>
            <input className="input" value={draft.subtitle} onChange={(e) => set('subtitle', e.target.value)} />
            <label className="mono small">tags (comma separated)</label>
            <input
              className="input mono"
              value={(draft.tags || []).join(', ')}
              onChange={(e) => set('tags', e.target.value.split(',').map((t) => t.trim()).filter(Boolean))}
            />
            <div className="row">
              {draft.reflection?.length > 0 && (
                <button className="link mono small" onClick={() => set('reflection', [])}>
                  [remove reflection questions]
                </button>
              )}
              {draft.prayer && (
                <button className="link mono small" onClick={() => set('prayer', '')}>
                  [remove prayer]
                </button>
              )}
            </div>
            <details>
              <summary className="mono small">advanced: edit full structure (JSON)</summary>
              <textarea className="input mono json" rows={18} value={json} onChange={(e) => setJson(e.target.value)} />
              <button className="btn" onClick={applyJson}>
                apply JSON
              </button>
            </details>
            <div className="row actions">
              <button className="btn" onClick={() => { setDraft(null); setEditing(null); setLog([]); }}>
                discard
              </button>
              <button className="btn solid" disabled={busy} onClick={publish}>
                {editing ? 'save changes ↵' : 'publish ↵'}
              </button>
            </div>
          </div>

          <div className="preview">
            <p className="mono label">
              &gt; preview <span className="mute">— click any text to edit it · click away to save · esc to cancel · **bold** *italic*</span>
            </p>
            <div className="preview-card">
              <Html as="h1" className="post-title" raw={draft.title} html={escapeHtml(draft.title)} onSave={(t) => set('title', t)} />
              <Html
                className="post-sub"
                raw={draft.subtitle || ''}
                html={draft.subtitle ? escapeHtml(draft.subtitle) : '<span class="mute">+ add subtitle</span>'}
                onSave={(t) => set('subtitle', t)}
              />
              <ReadingChips scripture={draft.scripture} />
              <PostBody
                post={{ sections: [], reflection: [], prayer: '', ...draft }}
                onEdit={(path, value) => setDraft((d) => setIn(d, path, value))}
              />
            </div>
            <p className="mono mute small">Tip: empty a paragraph completely to remove it from the post.</p>
          </div>
        </div>
      )}

      <div className="manage">
        <p className="mono label">
          &gt; published <span className="mute">[{posts.length}]</span>
        </p>
        <ul className="manage-list mono">
          {posts.map((p) => (
            <li key={p.slug}>
              <a href={`/p/${p.slug}`} target="_blank" rel="noreferrer">
                {p.title}
              </a>
              <span className="mute small">{new Date(p.publishedAt).toLocaleDateString('en-GB')}</span>
              <button className="link" onClick={() => edit(p)}>
                [edit]
              </button>
              <button className="link danger" onClick={() => remove(p.slug)}>
                [delete]
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
