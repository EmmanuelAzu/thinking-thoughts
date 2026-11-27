import { inline, gatewayUrl } from '@/lib/bible';

// Renders formatted text. When `onSave` is given (studio preview), the element becomes
// click-to-edit: on focus it shows the raw text (with **bold** / *italic* markers), on blur it saves.
export function Html({ as: Tag = 'p', html, className = '', raw, onSave }) {
  if (!onSave) return <Tag className={className || undefined} dangerouslySetInnerHTML={{ __html: html }} />;
  return (
    <Tag
      className={`${className} editable`.trim()}
      contentEditable
      suppressContentEditableWarning
      spellCheck
      title="Click to edit"
      dangerouslySetInnerHTML={{ __html: html }}
      onFocus={(e) => {
        e.currentTarget.innerText = raw || '';
      }}
      onBlur={(e) => {
        const t = e.currentTarget.innerText.replace(/ /g, ' ').replace(/\n{3,}/g, '\n\n').trim();
        if (t === (raw || '').trim()) e.currentTarget.innerHTML = html;
        else onSave(t);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.currentTarget.innerText = raw || '';
          e.currentTarget.blur();
        }
      }}
    />
  );
}

function Block({ b, v, save }) {
  const field = (key, value) => ({
    raw: value,
    html: inline(value, v),
    onSave: save ? (t) => save(key, t) : undefined,
  });
  switch (b.type) {
    case 'verse':
      return (
        <figure className="verse">
          <Html as="blockquote" {...field('text', b.text)} />
          {(b.reference || save) && (
            <figcaption className="mono">
              <span className="mute">// </span>
              {save ? (
                <Html as="span" raw={b.reference || ''} html={b.reference || 'add reference'} onSave={(t) => save('reference', t)} />
              ) : (
                <a href={gatewayUrl(b.reference, v)} target="_blank" rel="noopener noreferrer">
                  {b.reference}
                </a>
              )}
            </figcaption>
          )}
        </figure>
      );
    case 'quote':
      return (
        <figure className="quote">
          <Html as="blockquote" {...field('text', b.text)} />
          {b.reference && <figcaption className="mono">— {b.reference}</figcaption>}
        </figure>
      );
    case 'pullquote':
      return <Html className="pull" {...field('text', b.text)} />;
    case 'list': {
      const L = b.ordered ? 'ol' : 'ul';
      return (
        <L className="list">
          {b.items.map((it, i) => (
            <Html key={i} as="li" {...field(['items', i], it)} />
          ))}
        </L>
      );
    }
    default:
      return <Html {...field('text', b.text)} />;
  }
}

// `onEdit(path, value)` turns on click-to-edit (used by the studio preview).
export default function PostBody({ post, version = 'NKJV', onEdit }) {
  const at = (...base) => (onEdit ? (key, val) => onEdit([...base, ...[].concat(key)], val) : undefined);

  return (
    <div className="post-body">
      {post.sections.map((s, i) => (
        <section key={i} className="sec">
          {(s.heading || onEdit) && (
            <h2 className="sec-h">
              <span className="mono num">§{String(i + 1).padStart(2, '0')}</span>
              {onEdit ? (
                <Html as="span" raw={s.heading || ''} html={s.heading || '<span class="mute">+ add heading</span>'} onSave={(t) => onEdit(['sections', i, 'heading'], t)} />
              ) : (
                s.heading
              )}
            </h2>
          )}
          {s.blocks.map((b, j) => (
            <Block key={j} b={b} v={version} save={at('sections', i, 'blocks', j)} />
          ))}
        </section>
      ))}

      {post.reflection?.length > 0 && (
        <aside className="panel">
          <p className="mono label">&gt; reflect</p>
          <ol>
            {post.reflection.map((q, i) => (
              <Html key={i} as="li" raw={q} html={inline(q, version)} onSave={onEdit ? (t) => onEdit(['reflection', i], t) : undefined} />
            ))}
          </ol>
        </aside>
      )}

      {post.prayer && (
        <aside className="panel prayer">
          <p className="mono label">&gt; pray</p>
          {onEdit ? (
            <Html raw={post.prayer} html={inline(post.prayer, version)} onSave={(t) => onEdit(['prayer'], t)} />
          ) : (
            post.prayer.split(/\n\s*\n/).map((para, i) => <Html key={i} html={inline(para, version)} />)
          )}
          <p className="mono amen">amen_</p>
        </aside>
      )}

      <footer className="signoff">
        <p className="sig">Emmanuel A.</p>
        <p className="mono mute small">// end of thought_</p>
      </footer>
    </div>
  );
}

export function ReadingChips({ scripture, version = 'NKJV' }) {
  if (!scripture?.length) return null;
  return (
    <div className="chips mono">
      <span className="mute">readings:</span>
      {scripture.map((s) => (
        <a key={s.reference} className="chip" href={gatewayUrl(s.reference, version)} target="_blank" rel="noopener noreferrer">
          {s.reference}
        </a>
      ))}
    </div>
  );
}
