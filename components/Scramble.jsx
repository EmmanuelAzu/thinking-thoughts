'use client';
import { useEffect, useState } from 'react';

const NOISE = '01ΑΩאתΣΦ#$%&*+<>/\\|';

// Text that "decodes" itself from noise, left to right.
export default function Scramble({ text, duration = 1200, delay = 150 }) {
  const [out, setOut] = useState(text);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf;
    const start = performance.now() + delay;
    const tick = (now) => {
      const p = Math.max(0, Math.min(1, (now - start) / duration));
      const n = Math.floor(p * text.length);
      let s = '';
      for (let i = 0; i < text.length; i++) {
        s += i < n || text[i] === ' ' ? text[i] : NOISE[(Math.random() * NOISE.length) | 0];
      }
      setOut(s);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, duration, delay]);

  return (
    <span aria-label={text}>
      <span aria-hidden="true">{out}</span>
    </span>
  );
}
