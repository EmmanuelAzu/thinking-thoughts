'use client';
import { useEffect, useState } from 'react';

export default function ShareBar({ title, text }) {
  const [url, setUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [canNative, setCanNative] = useState(false);

  useEffect(() => {
    setUrl(window.location.href.split('#')[0]);
    setCanNative(typeof navigator !== 'undefined' && !!navigator.share);
  }, []);

  const msg = `${title} — Thinking Thoughts by Emmanuel A.`;
  const u = encodeURIComponent(url);
  const m = encodeURIComponent(msg);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  async function native() {
    try {
      await navigator.share({ title: msg, text, url });
    } catch {}
  }

  return (
    <div className="share mono" aria-label="Share this post">
      <span className="mute">share:</span>
      {canNative && (
        <button type="button" className="link" onClick={native}>
          [share]
        </button>
      )}
      <a className="link" href={`https://wa.me/?text=${m}%20${u}`} target="_blank" rel="noopener noreferrer">
        [whatsapp]
      </a>
      <a className="link" href={`https://twitter.com/intent/tweet?text=${m}&url=${u}`} target="_blank" rel="noopener noreferrer">
        [x]
      </a>
      <a className="link" href={`https://www.facebook.com/sharer/sharer.php?u=${u}`} target="_blank" rel="noopener noreferrer">
        [facebook]
      </a>
      <a className="link" href={`https://www.linkedin.com/sharing/share-offsite/?url=${u}`} target="_blank" rel="noopener noreferrer">
        [linkedin]
      </a>
      <button type="button" className="link" onClick={copy}>
        {copied ? '[copied ✓]' : '[copy link]'}
      </button>
    </div>
  );
}
