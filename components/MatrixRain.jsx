'use client';
import { useEffect, useRef } from 'react';

// Black-and-white digital rain made of Hebrew + Greek letters (the Bible's languages) and binary.
const GLYPHS = 'אבגדהוזחטיכלמנסעפצקרשתΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩαβγδεζηθλμξπσφψω0101';

export default function MatrixRain({ fontSize = 16 }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0, cols = 0, drops = [], speed = [], raf = 0, last = 0;

    const pick = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];

    function resize() {
      const r = canvas.parentElement.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / fontSize);
      drops = Array.from({ length: cols }, () => Math.random() * -(h / fontSize));
      speed = Array.from({ length: cols }, () => 0.45 + Math.random() * 0.8);
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, h);
      if (reduce) staticFrame();
    }

    function staticFrame() {
      ctx.font = `${fontSize}px ui-monospace, Menlo, monospace`;
      for (let i = 0; i < cols; i++) {
        const n = (Math.random() * (h / fontSize)) | 0;
        for (let j = 0; j < n; j += 2) {
          ctx.fillStyle = `rgba(255,255,255,${0.04 + Math.random() * 0.12})`;
          ctx.fillText(pick(), i * fontSize, j * fontSize);
        }
      }
    }

    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (t - last < 50) return;
      last = t;
      ctx.fillStyle = 'rgba(0,0,0,0.085)';
      ctx.fillRect(0, 0, w, h);
      ctx.font = `${fontSize}px ui-monospace, Menlo, monospace`;
      for (let i = 0; i < cols; i++) {
        const y = drops[i] * fontSize;
        if (y > 0) {
          const head = Math.random() < 0.06;
          ctx.fillStyle = head ? 'rgba(255,255,255,0.95)' : `rgba(255,255,255,${0.25 + speed[i] * 0.35})`;
          ctx.fillText(pick(), i * fontSize, y);
        }
        if (y > h && Math.random() > 0.97) drops[i] = 0;
        drops[i] += speed[i];
      }
    }

    resize();
    window.addEventListener('resize', resize);
    if (!reduce) raf = requestAnimationFrame(frame);

    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduce) raf = requestAnimationFrame(frame);
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [fontSize]);

  return <canvas ref={ref} className="rain" aria-hidden="true" />;
}
